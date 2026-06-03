"use server"

import { db } from "@/lib/db/index"
import { players } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import type { InventoryItem } from "@/lib/types"
import { eq, and } from "drizzle-orm"

// Get player inventory - for now returns empty array since we don't have inventory table
// TODO: Add inventory table to schema when needed
export async function getPlayerInventory(sessionId: string): Promise<InventoryItem[]> {
  const userId = await getUserId()
  
  // Verify player is in this session
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.sessionId, sessionId),
      eq(players.userId, userId)
    ))
  
  if (!player) {
    throw new Error("Player not found")
  }

  // Inventory system not yet implemented - return empty array
  return []
}
