"use server"

import { revalidatePath } from "next/cache"
import { eq } from "drizzle-orm"
import { parseBirthday } from "@/lib/auth/calendar-age"
import { db } from "@/lib/db/index"
import { gameSessions, players, aiAuditLog, user, guestConsentLog } from "@/lib/db/schema"
import { SIGNUP_LEGAL_CHECKBOX_TEXT } from "@/lib/legal/signup-consent-copy"
import { getAuthSession, getAnonUserId, clearAnonCookies, isAdultAccount, requireAccountUser } from "@/lib/auth"
import { isGuestEmail } from "@/lib/auth/guest-session"
import {
  AUTH_SESSION_LOOKUP_TIMEOUT_MS,
  type AdultGateStatus,
  resolveAdultGateStatus,
} from "@/lib/auth/adult-status"
import { logger } from "@/lib/logger"
import { headers } from "next/headers"
import { auth } from "@/lib/auth-server"
import { LEGAL_VERSIONS } from "@/lib/legal/versions"
import { postgresErrorCode } from "@/lib/security/postgres-error"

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

  const owned = await db.transaction(async (tx) => {
    const ownedSessions = await tx
      .update(gameSessions)
      .set({ owner_user_id: accountId })
      .where(eq(gameSessions.owner_user_id, anonId))
      .returning({ id: gameSessions.id })

    await tx
      .update(players)
      .set({ user_id: accountId })
      .where(eq(players.user_id, anonId))

    await tx
      .update(aiAuditLog)
      .set({ user_id: accountId })
      .where(eq(aiAuditLog.user_id, anonId))

    return ownedSessions
  })

  await clearAnonCookies()

  logger.info("guest_games_claimed", { accountId, count: owned.length })
  revalidatePath("/")
  return { claimed: owned.length }
}

/** Delete the guest tale, consent rows, and cookies without creating an account. */
export async function deleteGuestTale(): Promise<void> {
  const anonId = await getAnonUserId()
  if (!anonId) {
    await clearAnonCookies()
    return
  }

  const [row] = await db.select({ email: user.email }).from(user).where(eq(user.id, anonId))
  if (!row || !isGuestEmail(row.email)) {
    await clearAnonCookies()
    return
  }

  await db.transaction(async (tx) => {
    await tx.delete(gameSessions).where(eq(gameSessions.owner_user_id, anonId))
    try {
      await tx.delete(guestConsentLog).where(eq(guestConsentLog.guestUserId, anonId))
    } catch (err) {
      if (postgresErrorCode(err) !== "42501") throw err
      logger.warn("guest_consent_log_delete_denied", { guestUserId: anonId })
    }
    await tx.delete(user).where(eq(user.id, anonId))
  })

  await clearAnonCookies()
  logger.info("guest_tale_deleted", { guestUserId: anonId })
  revalidatePath("/")
}

/**
 * Attest the account's date of birth (server-side age gate; immutable once
 * set, so users cannot flip ages to dodge the mature-content gate).
 */
export async function setDateOfBirth(dobIso: string): Promise<{ adult: boolean }> {
  const { id: accountId } = await requireAccountUser()

  const dob = parseBirthday(dobIso)
  if (!dob) throw new Error("Enter a valid date of birth")

  const [existing] = await db
    .select({ dateOfBirth: user.dateOfBirth })
    .from(user)
    .where(eq(user.id, accountId))
  if (existing?.dateOfBirth) {
    throw new Error("Date of birth is already set on this account")
  }

  await db.update(user)
    .set({ dateOfBirth: dob, updatedAt: new Date() })
    .where(eq(user.id, accountId))

  revalidatePath("/account")
  return { adult: await isAdultAccount() }
}

async function getAuthSessionForAdultGate(): Promise<{
  userId: string | null
  error?: AdultGateStatus
}> {
  try {
    const headerList = await headers()
    const sessionResult = await Promise.race([
      auth.api.getSession({ headers: headerList }).then((session) => ({ type: "session" as const, session })),
      new Promise<{ type: "timeout" }>((resolve) => {
        setTimeout(() => resolve({ type: "timeout" }), AUTH_SESSION_LOOKUP_TIMEOUT_MS)
      }),
    ])

    if (sessionResult.type === "timeout") {
      return {
        userId: null,
        error: {
          kind: "error",
          message: "Checking your account took too long. Try again.",
        },
      }
    }

    return { userId: sessionResult.session?.user?.id ?? null }
  } catch (err) {
    logger.error("adult_gate_session_failed", { err: String(err) })
    return {
      userId: null,
      error: {
        kind: "error",
        message: "We could not verify your account. Try again.",
      },
    }
  }
}

/** Whether the current account may enable mature mode (18+ attestation). */
export async function getAdultStatus(): Promise<AdultGateStatus> {
  try {
    const sessionLookup = await getAuthSessionForAdultGate()
    if (sessionLookup.error) return sessionLookup.error
    if (!sessionLookup.userId) return { kind: "sign_in_required" }

    const [row] = await db
      .select({ dateOfBirth: user.dateOfBirth })
      .from(user)
      .where(eq(user.id, sessionLookup.userId))

    return resolveAdultGateStatus({
      userId: sessionLookup.userId,
      dateOfBirth: row?.dateOfBirth ?? null,
    })
  } catch (err) {
    logger.error("adult_gate_status_failed", { err: String(err) })
    return {
      kind: "error",
      message: "We could not verify your account. Try again.",
    }
  }
}

export async function recordLegalAcceptance(): Promise<{ ok: true } | { ok: false }> {
  let accountId: string
  try {
    accountId = (await requireAccountUser()).id
  } catch {
    return { ok: false }
  }

  try {
    await db
      .update(user)
      .set({
        termsAcceptedAt: new Date(),
        termsVersion: LEGAL_VERSIONS.terms,
        privacyVersion: LEGAL_VERSIONS.privacy,
        signupLegalCheckboxText: SIGNUP_LEGAL_CHECKBOX_TEXT,
        updatedAt: new Date(),
      })
      .where(eq(user.id, accountId))
    return { ok: true }
  } catch (err) {
    if (postgresErrorCode(err) === "42703") {
      logger.info("legal_acceptance_column_missing")
      return { ok: true }
    }
    logger.error("legal_acceptance_failed", { err: String(err) })
    return { ok: false }
  }
}
