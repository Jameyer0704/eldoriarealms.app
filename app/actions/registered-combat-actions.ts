"use server"

import { randomUUID } from "node:crypto"
import { and, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { assertSessionAccess } from "@/lib/auth/assert-session-access"
import { db } from "@/lib/db/index"
import { gameEvents, gameSessions, inventory, players } from "@/lib/db/schema"
import { armorClassFromGear } from "@/lib/game/combat/armor"
import { readRegisteredCombat } from "@/lib/game/combat/persist"
import type { CombatActionRequest, CombatEncounter } from "@/lib/game/combat/types"
import { encounterFlag } from "@/lib/game/explore/combat-rewards"
import { questFlagsFromMemory } from "@/lib/game/explore/conditions"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { combatLocationCandidates } from "@/lib/game/play/combat-location"
import type { ExploreScene } from "@/lib/game/explore/schema"
import {
  combatGearFromInventory,
  combatPlayerFromRow,
  combatSpellsFromPlayer,
  enemyTemplateFromScene,
  inventoryWritesFromCombat,
} from "@/lib/game/play/combat-bridge"
import { isKicked, isPlayerMuted, parsePartyGate } from "@/lib/game/party-gate"
import { resolveAuthoritativeCombatTurn } from "@/lib/game/turn/turn-combat"
import type { InventoryItem, Player } from "@/lib/types"

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

export type RegisteredCombatResult = {
  encounter: CombatEncounter
  player: Player
  refused?: string
}

async function lockSeat(tx: Transaction, sessionId: string, userId: string) {
  const [session] = await tx.select().from(gameSessions).where(eq(gameSessions.id, sessionId)).for("update")
  if (!session) throw new Error("SESSION_NOT_FOUND")
  const [player] = await tx
    .select()
    .from(players)
    .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))
    .for("update")
  const memory = { ...((session.story_memory ?? {}) as Record<string, unknown>) }
  if (!player || isKicked(parsePartyGate(memory.partyGate), userId)) throw new Error("NO_SEAT")
  return { session, player, memory }
}

function asPlayer(row: typeof players.$inferSelect): Player {
  return row as unknown as Player
}

function sceneForCombat(memory: Record<string, unknown>, playerLocation: string | null): ExploreScene | undefined {
  for (const id of combatLocationCandidates(memory, playerLocation)) {
    const scene = getExploreSceneByLocationId(id)
    if (scene) return scene
  }
  return undefined
}

function asInventory(rows: Array<typeof inventory.$inferSelect>): InventoryItem[] {
  return rows.map((row) => ({
    id: row.id,
    player_id: row.player_id ?? "",
    item_name: row.item_name,
    item_type: row.item_type ?? "misc",
    description: row.description ?? "",
    quantity: row.quantity ?? 1,
    damage: row.damage ?? null,
    armor_bonus: row.armor_bonus ?? 0,
    is_equipped: row.is_equipped ?? false,
    value_gp: row.value_gp ?? 0,
    weight_lb: row.weight_lb ?? 0,
    slot: row.slot ?? null,
    rarity: row.rarity ?? null,
    damage_type: row.damage_type ?? null,
    properties: (row.properties as Record<string, unknown> | null) ?? null,
    created_at: row.created_at ? row.created_at.toISOString() : new Date().toISOString(),
  }))
}

async function persistCombatWrites(
  tx: Transaction,
  input: {
    sessionId: string
    player: typeof players.$inferSelect
    memory: Record<string, unknown>
    before: InventoryItem[]
    result: ReturnType<typeof resolveAuthoritativeCombatTurn>
  },
) {
  const nextMemory = { ...input.result.memory }
  if (input.result.encounter.status === "victory") {
    const scene = sceneForCombat(input.memory, input.player.location)
    const flag = scene ? encounterFlag(scene) : undefined
    if (flag) {
      const flags = questFlagsFromMemory(nextMemory)
      nextMemory.questFlags = { ...flags, [flag]: true }
    }
  }
  await tx
    .update(players)
    .set({
      hit_points: input.result.player.hp,
      armor_class: input.result.player.storedAc,
      spell_slots: input.result.player.spellSlots,
      gold: input.result.player.gold,
      experience_points: input.result.player.xp,
      updated_at: new Date(),
    })
    .where(eq(players.id, input.player.id))

  for (const write of inventoryWritesFromCombat(input.before, input.result.inventory)) {
    if (write.op === "delete") {
      await tx.delete(inventory).where(eq(inventory.id, write.id))
    } else if (write.op === "update") {
      await tx.update(inventory).set({ quantity: write.quantity }).where(eq(inventory.id, write.id))
    } else {
      await tx.insert(inventory).values({
        player_id: input.player.id,
        item_name: write.name,
        item_type: write.itemType,
        quantity: write.quantity,
        is_equipped: false,
        properties: write.catalogItemId ? { catalogItemId: write.catalogItemId } : null,
      })
    }
  }

  await tx
    .update(gameSessions)
    .set({ story_memory: nextMemory, updated_at: new Date() })
    .where(eq(gameSessions.id, input.sessionId))
}

async function runRegisteredCombat(
  sessionId: string,
  command:
    | { type: "start" }
    | { type: "act"; action: CombatActionRequest }
    | { type: "sync-gear" },
): Promise<RegisteredCombatResult> {
  const { userId } = await assertSessionAccess(sessionId)
  return db.transaction(async (tx) => {
    const { session, player, memory } = await lockSeat(tx, sessionId, userId)
    if (
      session.status !== "playing" ||
      memory.archivedAt ||
      isPlayerMuted(player.conditions) ||
      !player.character_class ||
      !player.character_name
    ) {
      throw new Error("COMBAT_UNAVAILABLE")
    }
    if (
      session.max_players > 1 &&
      session.current_turn_player_id &&
      session.current_turn_player_id !== player.id
    ) {
      throw new Error("NOT_YOUR_TURN")
    }

    const bagRows = await tx.select().from(inventory).where(eq(inventory.player_id, player.id))
    const bag = asInventory(bagRows)
    const snapshot = combatPlayerFromRow(asPlayer(player))
    const gear = combatGearFromInventory(bag)
    const spells = combatSpellsFromPlayer(asPlayer(player))

    let resolved
    if (command.type === "start") {
      if (readRegisteredCombat(memory)) throw new Error("COMBAT_ACTIVE")
      const scene = sceneForCombat(memory, player.location)
      const enemy = enemyTemplateFromScene(scene ?? undefined, memory, player.level)
      if (!enemy) throw new Error("NO_ENCOUNTER")
      resolved = resolveAuthoritativeCombatTurn({
        memory,
        player: snapshot,
        inventory: gear,
        spells,
        command: {
          type: "start",
          enemy,
          ownerPlayerId: player.id,
          seed: randomUUID(),
        },
      })
    } else {
      resolved = resolveAuthoritativeCombatTurn({
        memory,
        player: snapshot,
        inventory: gear,
        spells,
        command,
      })
    }

    if (resolved.refused) {
      return { encounter: resolved.encounter, player: asPlayer(player), refused: resolved.refused }
    }

    await persistCombatWrites(tx, {
      sessionId,
      player,
      memory,
      before: bag,
      result: resolved,
    })

    if (resolved.encounter.status !== "active") {
      const foe = resolved.encounter.fighters.find((fighter) => fighter.team === "enemy")
      const outcome =
        resolved.encounter.status === "victory"
          ? `defeated ${foe?.name ?? "the foe"}`
          : resolved.encounter.status === "fled"
            ? `withdrew from ${foe?.name ?? "the fight"}`
            : `fell to ${foe?.name ?? "the foe"} and recovered at ${resolved.player.hp} HP`
      await tx.insert(gameEvents).values({
        session_id: sessionId,
        player_id: player.id,
        event_type: "combat",
        message: `${player.character_name} ${outcome}. Combat ends.`,
      })
    }

    const [updated] = await tx.select().from(players).where(eq(players.id, player.id))
    return {
      encounter: resolved.encounter,
      player: asPlayer(updated ?? player),
    }
  }).then((result) => {
    revalidatePath(`/game/${sessionId}`)
    return result
  })
}

export async function startRegisteredCombatTurn(sessionId: string): Promise<RegisteredCombatResult> {
  return runRegisteredCombat(sessionId, { type: "start" })
}

export async function actRegisteredCombatTurn(
  sessionId: string,
  action: CombatActionRequest,
): Promise<RegisteredCombatResult> {
  return runRegisteredCombat(sessionId, { type: "act", action })
}

export async function syncRegisteredCombatGear(sessionId: string): Promise<RegisteredCombatResult | null> {
  const { userId } = await assertSessionAccess(sessionId)
  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, sessionId)).limit(1)
  if (!session) throw new Error("SESSION_NOT_FOUND")
  if (!readRegisteredCombat(session.story_memory)) return null
  void userId
  return runRegisteredCombat(sessionId, { type: "sync-gear" })
}

export async function recomputePlayerArmorClass(sessionId: string, playerId: string): Promise<number> {
  const [player] = await db.select().from(players).where(eq(players.id, playerId)).limit(1)
  if (!player) throw new Error("Player not found in this session")
  const bagRows = await db.select().from(inventory).where(eq(inventory.player_id, playerId))
  const snapshot = combatPlayerFromRow(asPlayer(player))
  const gear = combatGearFromInventory(asInventory(bagRows))
  const ac = armorClassFromGear(snapshot, gear)
  await db
    .update(players)
    .set({ armor_class: ac, updated_at: new Date() })
    .where(eq(players.id, playerId))
  if (readRegisteredCombat((await db.select().from(gameSessions).where(eq(gameSessions.id, sessionId)).limit(1))[0]?.story_memory)) {
    await syncRegisteredCombatGear(sessionId)
  }
  return ac
}
