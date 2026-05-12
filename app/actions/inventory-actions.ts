"use server"

import { sql } from "@/lib/db"
import type { InventoryItem } from "@/lib/types"
import { playerSessionAccessSchema } from "@/lib/game/schemas"
import { requireSessionPlayer } from "@/lib/player-access"

export async function getPlayerInventory(sessionId: string, playerToken: string): Promise<InventoryItem[]> {
  const input = playerSessionAccessSchema.parse({ sessionId, playerToken })
  const player = await requireSessionPlayer(input.sessionId, input.playerToken)
  const items = await sql`
    SELECT * FROM inventory
    WHERE player_id = ${player.id}
    ORDER BY created_at ASC
  `

  return items as InventoryItem[]
}
