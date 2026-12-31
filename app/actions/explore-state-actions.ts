"use server"

import { randomInt, randomUUID } from "node:crypto"
import { and, asc, desc, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { recordBossVictoryFlags } from "@/lib/game/explore/combat-memory"
import { assertSessionAccess } from "@/lib/auth/assert-session-access"
import { z } from "zod"
import { db } from "@/lib/db/index"
import { gameEvents, gameSessions, inventory, players } from "@/lib/db/schema"
import { parseDifficultyMode } from "@/lib/game/difficulty"
import { playerActionSchema } from "@/lib/game/explore/action-validate"
import { activeFighter, playerFighter } from "@/lib/game/explore/combat-initiative"
import { activeEncounter, readCombatFromMemory, writeCombatToMemory } from "@/lib/game/explore/combat-memory"
import { readRegisteredCombat, rejectClientCombatPatch } from "@/lib/game/combat/persist"
import { combatIsActive } from "@/lib/game/turn/turn-combat"
import {
  resolveExploreCombatAction,
  resolveExploreCombatEnemyTurn,
} from "@/lib/game/explore/combat-resolve"
import { encounterFlag, victoryReward } from "@/lib/game/explore/combat-rewards"
import { combatLocationCandidates } from "@/lib/game/play/combat-location"
import { defaultPlayerCellForScene, startExploreCombat } from "@/lib/game/explore/combat-start"
import type { CombatActionResult, ExploreCombatPhase } from "@/lib/game/explore/combat-types"
import { questFlagsFromMemory } from "@/lib/game/explore/conditions"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { mergeExploreIntoStoryMemory } from "@/lib/game/explore/merge-explore-memory"
import { parseExploreState, type ExplorePersistedState } from "@/lib/game/explore/parse-state"
import { isKicked, isPlayerMuted, parsePartyGate } from "@/lib/game/party-gate"
import { rollTurn } from "@/lib/game/roll-turn"
import { saveProgression } from "@/lib/game/save-progression"
import { parseStoryMemory } from "@/lib/game/story-memory"
import { worldView } from "@/lib/game/world-view"
import type { GameEvent } from "@/lib/types"

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

async function lockSeat(tx: Transaction, sessionId: string, userId: string) {
  const [session] = await tx
    .select()
    .from(gameSessions)
    .where(eq(gameSessions.id, sessionId))
    .for("update")
  if (!session) throw new Error("SESSION_NOT_FOUND")
  const [player] = await tx
    .select()
    .from(players)
    .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))
    .for("update")
  const memory = { ...session.story_memory }
  if (!player || isKicked(parsePartyGate(memory.partyGate), userId)) throw new Error("NO_SEAT")
  return { session, player, memory }
}

export async function patchExploreState(
  sessionId: string,
  patch: Partial<ExplorePersistedState>,
): Promise<ExplorePersistedState> {
  const { userId } = await assertSessionAccess(sessionId)
  const state = await db.transaction(async (tx) => {
    const { memory } = await lockSeat(tx, sessionId, userId)
    const merged = mergeExploreIntoStoryMemory(memory, patch)
    await tx
      .update(gameSessions)
      .set({ story_memory: merged, updated_at: new Date() })
      .where(eq(gameSessions.id, sessionId))
    return parseExploreState(merged.explore)
  })
  revalidatePath(`/game/${sessionId}`)
  return state
}

const commandSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("start") }).strict(),
  z
    .object({
      kind: z.literal("act"),
      encounterId: z.string().uuid(),
      revision: z.number().int().nonnegative(),
      action: playerActionSchema,
    })
    .strict(),
])

async function checkStoryTurn(
  tx: Transaction,
  player: typeof players.$inferSelect,
  memory: Record<string, unknown>,
) {
  const rows = await tx
    .select()
    .from(gameEvents)
    .where(eq(gameEvents.session_id, player.session_id))
    .orderBy(desc(gameEvents.created_at), desc(gameEvents.id))
    .limit(24)
  const lastDecision = rows.find(
    (e) => e.event_type === "player_action" || e.event_type === "narration",
  )
  const story = parseStoryMemory(memory)
  const captured = story?.lastTurn ? Date.parse(story.lastTurn.capturedAt) : 0
  const decisionTime = lastDecision?.created_at.getTime() ?? 0
  const events = rows.reverse()
  const scene = worldView(events as unknown as GameEvent[], player.location ?? "", story, player.id)
  if (
    rollTurn(events) ||
    scene.foes.some((f) => f.current_hp > 0) ||
    (lastDecision?.event_type === "player_action" && Date.now() - decisionTime < 70_000) ||
    (captured > decisionTime && Date.now() - captured < 70_000)
  ) {
    throw new Error("STORY_TURN_PENDING")
  }
  return story?.player
}

function finishEnemyTurns(result: CombatActionResult, grid: string[]) {
  let combat = result.combat!
  let resolved = result
  for (let i = 0; i < combat.order.length && combat.status === "active"; i++) {
    if (activeFighter(combat)?.team !== "enemy") break
    const enemy = resolveExploreCombatEnemyTurn(combat, grid)
    combat = enemy.combat!
    resolved = {
      ...enemy,
      actionId: result.actionId,
      applied: [...resolved.applied, ...enemy.applied],
      narrationHint:
        i === 0 ? enemy.narrationHint : resolved.narrationHint + " " + enemy.narrationHint,
    }
  }
  return { ...resolved, combat: { ...combat, revision: combat.revision + 1 } }
}

/** Resolve one command and all intervening enemy turns under the same session lock. */
export async function takeExploreCombatTurn(
  sessionId: string,
  input: z.infer<typeof commandSchema>,
): Promise<CombatActionResult> {
  const { userId } = await assertSessionAccess(sessionId)
  const command = commandSchema.parse(input)
  return db.transaction(async (tx) => {
    const { session, player, memory } = await lockSeat(tx, sessionId, userId)
    if (
      session.status !== "playing" ||
      memory.archivedAt ||
      isPlayerMuted(player.conditions) ||
      !player.character_class ||
      !player.character_name ||
      player.is_dying ||
      player.hit_points <= 0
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
    if (command.kind === "start" && readRegisteredCombat(memory)) throw new Error("COMBAT_ACTIVE")
    const saved = activeEncounter(memory)
    if (
      command.kind === "act" &&
      (!saved ||
        saved.ownerPlayerId !== player.id ||
        saved.encounterId !== command.encounterId ||
        saved.revision !== command.revision ||
        command.action.sessionId !== sessionId ||
        command.action.source !== "combat")
    ) {
      throw new Error("STALE_COMBAT")
    }
    const scene = combatLocationCandidates(memory, player.location)
      .map((id) => getExploreSceneByLocationId(id))
      .find((row) => row?.combat?.enabled)
    const flag = scene && encounterFlag(scene)
    if (!scene?.combat?.enabled || !flag) throw new Error("NO_ENCOUNTER")
    const flags = questFlagsFromMemory(memory)
    if (flags[flag]) throw new Error("ENCOUNTER_CLEARED")
    let initial: CombatActionResult
    if (command.kind === "start") {
      if (saved) throw new Error("COMBAT_ACTIVE")
      const settings = await checkStoryTurn(tx, player, memory)
      initial = startExploreCombat(
        {
          source: "spawn",
          sessionId,
          locationId: scene.locationId,
          seed: randomUUID(),
          clientTurn: 0,
          playerCell: defaultPlayerCellForScene(scene),
          enemyIds: [],
          ownerPlayerId: player.id,
          difficultyMode: parseDifficultyMode(settings?.difficulty),
          rescuesUsed: settings?.rescuesUsed,
          hero: {
            ...player,
            character_class: player.character_class,
            character_name: player.character_name,
          },
        },
        scene,
      ).result
      // Do not let a previous story rewind undo this encounter or restore spent HP.
      delete memory.lastTurn
      memory.rewindSpent = true
    } else {
      if (!saved || saved.locationId.replaceAll("_", "-") !== scene.locationId.replaceAll("_", "-")) {
        throw new Error("STALE_COMBAT")
      }
      // Honor any healing since the last command. Never accept a client HP total or dice seed.
      const hero = playerFighter(saved)!
      hero.hp = player.hit_points
      hero.maxHp = player.max_hit_points
      hero.ac = player.armor_class
      saved.seed = randomUUID()
      initial = resolveExploreCombatAction(
        { combat: saved, action: command.action, contentMode: "standard" },
        scene.walkable,
      )
      if (initial.refused) return { ...initial, combat: saved }
    }

    const result = finishEnemyTurns(initial, scene.walkable)
    const { combat } = result
    const hero = playerFighter(combat)!
    const hp = hero.hp
    const event = { session_id: sessionId, player_id: player.id }
    if (combat.status === "victory") {
      const reward = victoryReward(combat, scene, player.level, {
        next: () => randomInt(2 ** 32) / 2 ** 32,
      })
      const prior = memory.questFlags
      const existing = prior && typeof prior === "object" && !Array.isArray(prior) ? prior : flags
      memory.questFlags = { ...existing, [reward.flag]: true }
      const updated = await saveProgression(tx, { ...player, hit_points: hp }, reward)
      hero.hp = updated.hit_points
      hero.maxHp = updated.max_hit_points
      await tx.insert(inventory).values(
        reward.items.map((item) => ({
          player_id: player.id,
          item_name: item.name,
          item_type: item.kind,
          quantity: 1,
          description: item.passiveEffect,
          rarity: item.rarity,
          slot: item.slot,
          weight_lb: Math.round(item.weightLb),
          value_gp: item.valueGp ?? 0,
          properties: { catalogItemId: item.id },
        })),
      )
      await tx.insert(gameEvents).values({ ...event, event_type: "loot", message: reward.message })
      result.ui = { ...result.ui, banner: `Victory · ${reward.message}` }
    } else if (hp !== player.hit_points) {
      await tx
        .update(players)
        .set({ hit_points: hp, updated_at: new Date() })
        .where(eq(players.id, player.id))
    }
    if (combat.status === "defeat") {
      const previous = memory.player && typeof memory.player === "object" ? memory.player : {}
      memory.player = { ...previous, rescuesUsed: combat.rescuesUsed }
    }
    let turn = session.current_turn_player_id
    if (combat.status !== "active") {
      const foe = combat.fighters.find((f) => f.team === "enemy")!
      const outcome =
        combat.status === "victory"
          ? `defeated ${foe.name}`
          : combat.status === "fled"
            ? `withdrew from ${foe.name}`
            : `fell to ${foe.name} and recovered at ${hp} HP`
      await tx
        .insert(gameEvents)
        .values({
          ...event,
          event_type: "combat",
          message: `${player.character_name} ${outcome}. Combat ends.`,
        })
      if (session.max_players > 1) {
        const seats = await tx
          .select({ id: players.id })
          .from(players)
          .where(eq(players.session_id, sessionId))
          .orderBy(asc(players.created_at))
        const index = seats.findIndex((seat) => seat.id === player.id)
        turn = seats.length > 1 ? seats[(index + 1) % seats.length].id : null
      }
    } else if (session.max_players > 1) turn = player.id
    writeCombatToMemory(memory, combat)
    await tx
      .update(gameSessions)
      .set({ story_memory: memory, current_turn_player_id: turn, updated_at: new Date() })
      .where(eq(gameSessions.id, sessionId))
    return { ...result, combat }
  })
}

export async function patchExploreCombat(
  sessionId: string,
  combat: ExploreCombatPhase | null,
): Promise<void> {
  await assertSessionAccess(sessionId)
  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, sessionId)).limit(1)
  if (!session) throw new Error("SESSION_NOT_FOUND")

  const raw = { ...((session.story_memory ?? {}) as Record<string, unknown>) }
  const registeredExplore = activeEncounter(raw) ?? readCombatFromMemory(raw)
  if (combat) {
    if (
      !registeredExplore ||
      registeredExplore.status !== "active" ||
      !registeredExplore.ownerPlayerId ||
      registeredExplore.encounterId !== combat.encounterId ||
      registeredExplore.ownerPlayerId !== combat.ownerPlayerId
    ) {
      throw new Error("ENCOUNTER_NOT_REGISTERED")
    }
    // Client snapshots cannot rewrite HP, rewards, or turn order on a registered fight.
    return
  }
  if (combatIsActive(raw) || rejectClientCombatPatch(raw, raw.combat).ok) {
    throw new Error("ENCOUNTER_NOT_REGISTERED")
  }
  recordBossVictoryFlags(raw, combat)
  writeCombatToMemory(raw, null)
  await db
    .update(gameSessions)
    .set({ story_memory: raw, updated_at: new Date() })
    .where(eq(gameSessions.id, sessionId))

  revalidatePath(`/game/${sessionId}`)
}
