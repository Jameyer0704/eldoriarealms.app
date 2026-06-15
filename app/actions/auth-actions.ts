"use server"

import { revalidatePath } from "next/cache"
import { eq } from "drizzle-orm"
import { z } from "zod"
import { db } from "@/lib/db/index"
import { gameSessions, players, aiAuditLog, user } from "@/lib/db/schema"
import { getAuthSession, getAnonUserId, clearAnonCookies, isAdultAccount } from "@/lib/auth"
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

/**
 * Attest the account's date of birth (server-side age gate; immutable once
 * set, so users cannot flip ages to dodge the mature-content gate).
 */
export async function setDateOfBirth(dobIso: string): Promise<{ adult: boolean }> {
  const session = await getAuthSession()
  if (!session?.user?.id) throw new Error("Sign in to attest your date of birth")

  const dob = z.coerce.date().parse(dobIso)
  const now = new Date()
  const oldest = new Date(now.getFullYear() - 120, 0, 1)
  if (dob > now || dob < oldest) throw new Error("Enter a valid date of birth")

  const [existing] = await db
    .select({ dateOfBirth: user.dateOfBirth })
    .from(user)
    .where(eq(user.id, session.user.id))
  if (existing?.dateOfBirth) {
    throw new Error("Date of birth is already set on this account")
  }

  await db.update(user)
    .set({ dateOfBirth: dob, updatedAt: new Date() })
    .where(eq(user.id, session.user.id))

  revalidatePath("/account")
  return { adult: await isAdultAccount() }
}

/** Whether the current account is a server-verified adult (mature gate). */
export async function getAdultStatus(): Promise<{ signedIn: boolean; adult: boolean; dobSet: boolean }> {
  const session = await getAuthSession()
  if (!session?.user?.id) return { signedIn: false, adult: false, dobSet: false }
  const [row] = await db
    .select({ dateOfBirth: user.dateOfBirth })
    .from(user)
    .where(eq(user.id, session.user.id))
  return { signedIn: true, adult: await isAdultAccount(), dobSet: !!row?.dateOfBirth }
}
