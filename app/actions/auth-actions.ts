"use server"

import { revalidatePath } from "next/cache"
import { eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { gameSessions, players, aiAuditLog } from "@/lib/db/schema"
import { getAuthSession, getAnonUserId, clearAnonCookies } from "@/lib/auth"
import { logger } from "@/lib/logger"

/**
 * Move games created as an anonymous guest onto the signed-in account.
 * Called from the auth UI right after a successful sign-up/sign-in.
 * No-op when there is no session, no anon cookie, or they are the same id.
 */
export async function claimGuestGames(): Promise<{ claimed: number }> {
  const session = await getAuthSession()
  const anonId = await getAnonUserId()

  if (!session?.user?.id || !anonId || anonId === session.user.id) {
    return { claimed: 0 }
  }

  const accountId = session.user.id

  const owned = await db
    .update(gameSessions)
    .set({ owner_user_id: accountId })
    .where(eq(gameSessions.owner_user_id, anonId))
    .returning({ id: gameSessions.id })

  await db
    .update(players)
    .set({ user_id: accountId })
    .where(eq(players.user_id, anonId))

  await db
    .update(aiAuditLog)
    .set({ user_id: accountId })
    .where(eq(aiAuditLog.user_id, anonId))

  await clearAnonCookies()

  logger.info("guest_games_claimed", { accountId, count: owned.length })
  revalidatePath("/")
  return { claimed: owned.length }
}
