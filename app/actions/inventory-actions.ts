"use server"

import { db } from "@/lib/db/index"
import { players, inventory, gameSessions } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import type { InventoryItem } from "@/lib/types"
import { eq, and, asc, sql } from "drizzle-orm"
import { lookupItem, ITEM_BY_NAME } from "@/lib/content/items"
import { bagEffect } from "@/lib/game/bag-effect"
import { roll } from "@/lib/game/dice"
import { storyItemById } from "@/lib/content/story-items"
import { applyGiftToNpc } from "@/lib/game/gift-flow"
import { applyStoryItemUse, readStoryItemId } from "@/lib/game/story-item-inventory"
import { storyMemoryFromDb } from "@/lib/ai/story-memory-updater"
import { createEmptyStoryMemory, type StoryMemory } from "@/lib/game/story-memory"
import { bondDefaultsFromRaw } from "@/lib/game/bonds/defaults"
import { nextRomanceStage } from "@/lib/game/bonds/stage-gates"
import type { StoryMemoryCompanion, StoryMemoryNpc } from "@/lib/game/story-memory"
import { revalidatePath } from "next/cache"
import { recomputePlayerArmorClass } from "@/app/actions/registered-combat-actions"

/** Resolve the player row for the current user in the given session.
 *  Throws if no match — every action calls this before touching inventory. */
async function getOwnedPlayer(session_id: string) {
  const userId = await getUserId()
  const [player] = await db
    .select()
    .from(players)
    .where(and(eq(players.session_id, session_id), eq(players.user_id, userId)))
  if (!player) throw new Error("Player not found in this session")
  return player
}

/** Map a raw DB row to the InventoryItem type expected by the client. */
function toInventoryItem(row: typeof inventory.$inferSelect): InventoryItem {
  return {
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
  }
}

// ── Public Actions ────────────────────────────────────────────────────────────

/** Return all inventory items for the current user's player in this session,
 *  ordered oldest-first so the UI is stable on every poll. */
export async function getPlayerInventory(session_id: string): Promise<InventoryItem[]> {
  const player = await getOwnedPlayer(session_id)

  const rows = await db
    .select()
    .from(inventory)
    .where(eq(inventory.player_id, player.id))
    .orderBy(asc(inventory.created_at))

  return rows.map(toInventoryItem)
}

/** Insert a new inventory row for the current user's player. */
export async function addInventoryItem(
  session_id: string,
  item: {
    item_name: string
    item_type?: string
    description?: string
    quantity?: number
    damage?: string
    armor_bonus?: number
  },
): Promise<InventoryItem> {
  const player = await getOwnedPlayer(session_id)

  const [inserted] = await db
    .insert(inventory)
    .values({
      player_id: player.id,
      item_name: item.item_name,
      item_type: item.item_type ?? "misc",
      description: item.description ?? null,
      quantity: item.quantity ?? 1,
      damage: item.damage ?? null,
      armor_bonus: item.armor_bonus ?? 0,
      is_equipped: false,
    })
    .returning()

  return toInventoryItem(inserted)
}

/** Insert one catalog-shaped inventory row for a library item grant. */
export async function grantLibraryItem(session_id: string, catalogItemId: string): Promise<InventoryItem | null> {
  const catalog = lookupItem(catalogItemId)
  if (!catalog) return null
  return addInventoryItem(session_id, {
    item_name: catalog.name,
    item_type: catalog.itemType,
    description: catalog.sensory,
    quantity: 1,
  })
}

/** Toggle equip state of an item.  Enforces ownership — the item's player_id
 *  must match the authenticated user's player, preventing cross-player edits. */
export async function setItemEquipped(
  session_id: string,
  itemId: string,
  equipped: boolean,
): Promise<InventoryItem> {
  const player = await getOwnedPlayer(session_id)

  // Ownership check: fetch the item and verify it belongs to this player.
  const [existing] = await db
    .select()
    .from(inventory)
    .where(and(eq(inventory.id, itemId), eq(inventory.player_id, player.id)))

  if (!existing) {
    throw new Error("Item not found or access denied")
  }

  const [updated] = await db
    .update(inventory)
    .set({ is_equipped: equipped })
    .where(eq(inventory.id, itemId))
    .returning()

  await recomputePlayerArmorClass(session_id, player.id)
  revalidatePath(`/game/${session_id}`)
  return toInventoryItem(updated)
}


// Follow the same lock order as rewind. A consumed dose and its effect must
// commit together, including removal of the last copy from the narrator's bag.
async function spendFromBag(sessionId: string, itemId: string, mode: "use" | "drop") {
  const userId = await getUserId()
  return db.transaction(async (tx) => {
    const [session] = await tx.select({ memory: gameSessions.story_memory })
      .from(gameSessions).where(eq(gameSessions.id, sessionId)).for("update")
    const [player] = await tx.select().from(players)
      .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId))).for("update")
    if (!session || !player) throw new Error("Player not found in this session")
    const [row] = await tx.select().from(inventory)
      .where(and(eq(inventory.id, itemId), eq(inventory.player_id, player.id))).for("update")
    if (!row || (row.quantity ?? 1) < 1) throw new Error("Item not found")
    let message = ""
    if (mode === "use") {
      const effect = bagEffect(row)
      if (!effect?.formula) throw new Error("This item has no healing effect.")
      if (player.is_dying || player.hit_points <= 0) {
        return { message: "Resolve the current encounter before using this item.", used: false, playerId: player.id }
      }
      const missing = player.max_hit_points - player.hit_points
      if (missing <= 0) return { message: "Already at full health. Item kept.", used: false, playerId: player.id }
      const flat = /^\d+$/.test(effect.formula)
      const amount = flat ? Number(effect.formula) : roll({ expression: effect.formula, rollType: "generic" }).total
      const healed = Math.min(missing, amount)
      await tx.update(players)
        .set({ hit_points: player.hit_points + healed, updated_at: new Date() })
        .where(eq(players.id, player.id))
      const detail = flat ? "" : `${effect.formula} rolled ${amount}. `
      message = `${row.item_name} · ${detail}Restored ${healed} HP.`
    }

    if (mode === "use" && (row.quantity ?? 1) > 1) {
      await tx.update(inventory).set({ quantity: (row.quantity ?? 1) - 1 }).where(eq(inventory.id, itemId))
    } else {
      await tx.delete(inventory).where(eq(inventory.id, itemId))
      const catalog = ITEM_BY_NAME[row.item_name.trim().toLowerCase()]
      const held = session.memory?.heldItemIds
      if (catalog && Array.isArray(held) && held.includes(catalog.id)) {
        const [other] = await tx.select({ id: inventory.id }).from(inventory)
          .innerJoin(players, eq(inventory.player_id, players.id))
          .where(and(
            eq(players.session_id, sessionId),
            sql`lower(trim(${inventory.item_name})) = ${catalog.name.toLowerCase()}`,
          )).limit(1)
        if (!other) {
          await tx.update(gameSessions).set({
            story_memory: { ...session.memory, heldItemIds: held.filter((id) => id !== catalog.id) },
            updated_at: new Date(),
          }).where(eq(gameSessions.id, sessionId))
        }
      }
    }
    return { message, used: mode === "use", playerId: player.id }
  })
}

export async function useInventoryItem(session_id: string, itemId: string) {
  return spendFromBag(session_id, itemId, "use")
}

export async function dropInventoryItem(session_id: string, itemId: string): Promise<void> {
  const result = await spendFromBag(session_id, itemId, "drop")
  await recomputePlayerArmorClass(session_id, result.playerId)
}

function bondRowPatch<T extends StoryMemoryNpc | StoryMemoryCompanion>(
  row: T,
  bondResult: ReturnType<typeof applyGiftToNpc>["bondResult"],
  turn: number,
): T {
  const bond = bondDefaultsFromRaw(row)
  const romanceable = "romanceable" in row ? row.romanceable : false
  const nextStage = nextRomanceStage(bond.stage, {
    affection: bondResult.meters.affinity,
    trust: bondResult.meters.trust,
    tension: bondResult.meters.tension,
    metTurns: (bond.metTurns ?? 0) + 1,
    romanceable,
    romanceDeclined: bond.romanceDeclined,
  })
  return {
    ...row,
    affection: bondResult.meters.affinity,
    trust: bondResult.meters.trust,
    tension: bondResult.meters.tension,
    stage: nextStage,
    stageTurn: nextStage !== bond.stage ? turn : bond.stageTurn,
    giftsReceived: bondResult.giftsReceived,
    affinityFromGifts: bondResult.affinityFromGifts,
    ...(bondResult.lastGiftDay !== undefined ? { lastGiftDay: bondResult.lastGiftDay } : {}),
  } as T
}

async function loadStoryMemory(session_id: string): Promise<StoryMemory> {
  const [session] = await db.select({ story_memory: gameSessions.story_memory })
    .from(gameSessions).where(eq(gameSessions.id, session_id))
  return storyMemoryFromDb(
    session?.story_memory,
    createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "story-first" }),
  )
}

async function saveStoryMemory(session_id: string, memory: StoryMemory) {
  await db.update(gameSessions)
    .set({ story_memory: memory as unknown as Record<string, unknown>, updated_at: new Date() })
    .where(eq(gameSessions.id, session_id))
}

async function findStoryInventoryRow(session_id: string, storyItemId: string, playerId: string) {
  const rows = await db.select().from(inventory).where(eq(inventory.player_id, playerId))
  for (const row of rows) {
    const props = row.properties as Record<string, unknown> | null
    if (props?.storyItemId === storyItemId) return row
  }
  return null
}

export async function giveStoryItem(
  session_id: string,
  itemId: string,
  npcId: string,
): Promise<{ reaction: string }> {
  const player = await getOwnedPlayer(session_id)
  const row = await findStoryInventoryRow(session_id, itemId, player.id)
  if (!row) throw new Error("Item not found")
  const storyItemId = readStoryItemId(toInventoryItem(row))
  if (!storyItemId) throw new Error("Not a story item")
  const memory = await loadStoryMemory(session_id)
  const npcRow =
    memory.npcs.find((n) => n.id === npcId) ?? memory.companions.find((c) => c.id === npcId)
  if (!npcRow) throw new Error("No one here to give it to.")
  const bond = bondDefaultsFromRaw(npcRow)
  const { reactionText, bondResult } = applyGiftToNpc({
    itemId: storyItemId,
    npcId,
    memory: memory as unknown as Record<string, unknown>,
    bond: {
      npcId,
      meters: {
        affinity: npcRow.affection,
        trust: npcRow.trust ?? 0,
        tension: npcRow.tension ?? 0,
      },
      stage: bond.stage,
      romanceable: "romanceable" in npcRow ? npcRow.romanceable : false,
      lastGiftDay: bond.lastGiftDay,
      giftsReceived: bond.giftsReceived,
      affinityFromGifts: bond.affinityFromGifts,
    },
  })
  if (!bondResult.applied) throw new Error("They won't accept that gift right now.")
  const turn = memory.facts?.length ?? 0
  const updated: StoryMemory = {
    ...memory,
    npcs: memory.npcs.map((n) => (n.id === npcId ? bondRowPatch(n, bondResult, turn) : n)),
    companions: memory.companions.map((c) => (c.id === npcId ? bondRowPatch(c, bondResult, turn) : c)),
  }
  await saveStoryMemory(session_id, updated)
  const qty = (row.quantity ?? 1) - 1
  if (qty <= 0) {
    await db.delete(inventory).where(eq(inventory.id, row.id))
  } else {
    await db.update(inventory).set({ quantity: qty }).where(eq(inventory.id, row.id))
  }
  revalidatePath(`/game/${session_id}`)
  return { reaction: reactionText ?? "They accept the gift quietly." }
}

export async function useStoryItem(
  session_id: string,
  itemId: string,
): Promise<{ message: string; usedUp: boolean }> {
  const player = await getOwnedPlayer(session_id)
  const row = await findStoryInventoryRow(session_id, itemId, player.id)
  if (!row) throw new Error("Item not found")
  const storyItemId = readStoryItemId(toInventoryItem(row))
  if (!storyItemId) throw new Error("Not a story item")
  const result = applyStoryItemUse(toInventoryItem(row))
  if (!result.applied) {
    const story = storyItemById(storyItemId)
    return { message: story?.use?.label ?? "Nothing happens.", usedUp: false }
  }
  if (!result.row) {
    await db.delete(inventory).where(eq(inventory.id, row.id))
  } else {
    await db.update(inventory).set({ quantity: result.row.quantity }).where(eq(inventory.id, row.id))
  }
  revalidatePath(`/game/${session_id}`)
  return {
    message: result.usedUpMessage ?? storyItemById(storyItemId)?.use?.label ?? "You use the item.",
    usedUp: Boolean(result.usedUpMessage),
  }
}

export async function inspectStoryItem(
  session_id: string,
  storyItemId: string,
): Promise<{ name: string; kind: string; look: string; story: string }> {
  const player = await getOwnedPlayer(session_id)
  const row = await findStoryInventoryRow(session_id, storyItemId, player.id)
  if (!row) throw new Error("Item not found")
  const story = storyItemById(storyItemId)
  if (!story) throw new Error("Unknown item")
  return {
    name: story.name,
    kind: story.kind,
    look: story.look,
    story: story.story,
  }
}
