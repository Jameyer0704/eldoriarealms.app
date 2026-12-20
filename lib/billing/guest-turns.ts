import "server-only"

import { and, eq, sql } from "drizzle-orm"
import { headers } from "next/headers"
import { db } from "@/lib/db/index"
import { aiAuditLog, guestIpTurns, user } from "@/lib/db/schema"
import { hashGuestConsentIpFromHeaders } from "@/lib/auth/guest-legal"
import { isGuestEmail } from "@/lib/auth/guest-session"
import { logger } from "@/lib/logger"
import { postgresErrorCode } from "@/lib/security/postgres-error"
import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"

export { GUEST_TURN_CAP }
export const GUEST_IP_DAILY_CAP = 12
export const GUEST_TURN_LIMIT = "GUEST_TURN_LIMIT"

function utcDayString(d: Date = new Date()): string {
  return d.toISOString().slice(0, 10)
}

export async function isGuestUserId(userId: string): Promise<boolean> {
  const [row] = await db.select({ email: user.email }).from(user).where(eq(user.id, userId))
  return isGuestEmail(row?.email)
}

export async function countGuestTurnsForUser(userId: string): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(aiAuditLog)
    .where(and(eq(aiAuditLog.user_id, userId), eq(aiAuditLog.kind, "turn")))
  return row?.n ?? 0
}

async function readIpTurnCount(ipHash: string, utcDay: string): Promise<number> {
  const [row] = await db
    .select({ turns: guestIpTurns.turns })
    .from(guestIpTurns)
    .where(and(eq(guestIpTurns.ipHash, ipHash), eq(guestIpTurns.utcDay, utcDay)))
  return row?.turns ?? 0
}

export async function assertGuestTurnAllowed(userId: string): Promise<void> {
  if (!(await isGuestUserId(userId))) return

  try {
    const headerList = await headers()
    const ipHash = hashGuestConsentIpFromHeaders(headerList)
    const utcDay = utcDayString()

    const [userTurns, ipTurns] = await Promise.all([
      countGuestTurnsForUser(userId),
      readIpTurnCount(ipHash, utcDay),
    ])

    if (userTurns >= GUEST_TURN_CAP || ipTurns >= GUEST_IP_DAILY_CAP) {
      throw new Error(GUEST_TURN_LIMIT)
    }
  } catch (err) {
    if (err instanceof Error && err.message === GUEST_TURN_LIMIT) throw err
    logger.error("guest_turn_guard_failed", { userId, err: String(err) })
    throw new Error(GUEST_TURN_LIMIT)
  }
}

export async function recordGuestIpTurnAfterSpend(userId: string): Promise<void> {
  if (!(await isGuestUserId(userId))) return
  try {
    const headerList = await headers()
    const ipHash = hashGuestConsentIpFromHeaders(headerList)
    const utcDay = utcDayString()
    await db
      .insert(guestIpTurns)
      .values({ ipHash, utcDay, turns: 1 })
      .onConflictDoUpdate({
        target: [guestIpTurns.ipHash, guestIpTurns.utcDay],
        set: { turns: sql`${guestIpTurns.turns} + 1` },
      })
  } catch (err) {
    if (postgresErrorCode(err) === "42P01") {
      logger.warn("guest_ip_turns_table_missing")
      return
    }
    logger.error("guest_ip_turn_record_failed", { userId, err: String(err) })
    throw new Error(GUEST_TURN_LIMIT)
  }
}

/** After a guest `kind=turn` audit row is written. */
export async function onGuestTurnMetered(userId: string | null): Promise<void> {
  if (!userId || !(await isGuestUserId(userId))) return
  await recordGuestIpTurnAfterSpend(userId)
}

export async function guestTurnsRemaining(userId: string): Promise<number> {
  const used = await countGuestTurnsForUser(userId)
  return Math.max(0, GUEST_TURN_CAP - used)
}