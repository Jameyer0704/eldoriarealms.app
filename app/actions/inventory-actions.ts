"use server"

import { sql } from "@/lib/db"
import type { InventoryItem } from "@/lib/types"

export async function getPlayerInventory(playerId: string): Promise<InventoryItem[]> {
  const items = await sql`
    SELECT * FROM inventory
    WHERE player_id = ${playerId}
    ORDER BY created_at ASC
  `

  return items as InventoryItem[]
}

export async function addItemToInventory(
  playerId: string,
  itemName: string,
  itemType: string,
  description: string,
  options?: {
    damage?: string
    armorBonus?: number
    quantity?: number
  },
): Promise<void> {
  await sql`
    INSERT INTO inventory (player_id, item_name, item_type, description, damage, armor_bonus, quantity)
    VALUES (
      ${playerId},
      ${itemName},
      ${itemType},
      ${description},
      ${options?.damage || null},
      ${options?.armorBonus || 0},
      ${options?.quantity || 1}
    )
  `
}
