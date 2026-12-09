import "server-only"
import { and, eq, isNotNull, sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { gameSessions, players } from "@/lib/db/schema"
import { getUserTier } from "@/lib/billing/quota"
import { tierLimits } from "@/lib/billing/tier-limits"

export class EntitlementError extends Error {
  constructor(
    message: string,
    readonly code: "ADVENTURE_LIMIT" | "CHARACTER_LIMIT",
  ) {
    super(message)
    this.name = "EntitlementError"
  }
}

export async function countSavedAdventures(userId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(gameSessions)
    .where(eq(gameSessions.owner_user_id, userId))
  return row?.count ?? 0
}

export async function countCharacterSlotsUsed(userId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(players)
    .where(
      and(
        eq(players.user_id, userId),
        isNotNull(players.character_name),
        sql`${players.character_name} <> ''`,
      ),
    )
  return row?.count ?? 0
}

export async function assertCanCreateAdventure(userId: string): Promise<void> {
  const limits = tierLimits(await getUserTier(userId))
  const count = await countSavedAdventures(userId)
  if (count >= limits.savedAdventures) {
    throw new EntitlementError(
      `You've reached your ${limits.savedAdventures} saved adventure limit. Upgrade for more shelves in your library.`,
      "ADVENTURE_LIMIT",
    )
  }
}

export async function assertCanCreateCharacter(userId: string): Promise<void> {
  const limits = tierLimits(await getUserTier(userId))
  const count = await countCharacterSlotsUsed(userId)
  if (count >= limits.characterSlots) {
    throw new EntitlementError(
      `You've reached your ${limits.characterSlots} character slot limit. Upgrade to meet more heroes.`,
      "CHARACTER_LIMIT",
    )
  }
}