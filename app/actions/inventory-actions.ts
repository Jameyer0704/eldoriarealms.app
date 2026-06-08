"use server"

import { db } from "@/lib/db/index"
import { players, inventory } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import type { InventoryItem } from "@/lib/types"
import { eq, and, asc } from "drizzle-orm"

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

  return toInventoryItem(updated)
}
