"use server"

import { getUserId, isGuest } from "@/lib/auth"
import { checkAiQuota, type QuotaStatus } from "@/lib/billing/quota"
import { GUEST_TURN_CAP, GUEST_TURN_LIMIT } from "@/lib/billing/guest-turns"
import { billableUserId, isAnonymousEmail } from "@/lib/billing/party-quota"
import { db } from "@/lib/db/index"
import { gameSessions, players, user } from "@/lib/db/schema"
import { eq, and } from "drizzle-orm"

export interface QuotaView {
  tier: string
  /** Included units used this window, capped at the allowance for the meter. */
  used: number
  /** null = unlimited */
  limit: number | null
  /** Banked turn-pack units. */
  credits: number
  /** Free refills daily. Paid refills monthly. */
  window: "day" | "month"
  /** 0..100; 100 when unlimited is treated as 0 (no bar). */
  pct: number
  /** Show the upgrade nudge at 80%+ of a finite limit. */
  nearLimit: boolean
}

function toQuotaView(quota: QuotaStatus): QuotaView {
  const limit = Number.isFinite(quota.limit) ? quota.limit : null
  const includedUsed = limit !== null ? Math.min(quota.used, limit) : quota.used
  const pct = limit && limit > 0 ? Math.min(100, Math.round((includedUsed / limit) * 100)) : 0
  return {
    tier: quota.tier,
    used: includedUsed,
    limit,
    credits: quota.credits,
    window: quota.window,
    pct,
    nearLimit: limit !== null && pct >= 80,
  }
}

function isGuestTurnLimit(err: unknown): boolean {
  return err instanceof Error && err.message === GUEST_TURN_LIMIT
}

/** Exhausted guest meter so a quota read can show the signup sheet instead of a 500. */
function exhaustedGuestQuotaView(): QuotaView {
  return {
    tier: "free",
    used: GUEST_TURN_CAP,
    limit: GUEST_TURN_CAP,
    credits: 0,
    window: "day",
    pct: 100,
    nearLimit: true,
  }
}

async function readQuotaView(
  userId: string,
  failOpen: boolean,
): Promise<QuotaView> {
  try {
    const quota = await checkAiQuota(userId, { failOpen })
    return toQuotaView(quota)
  } catch (err) {
    if (isGuestTurnLimit(err)) return exhaustedGuestQuotaView()
    throw err
  }
}

/** Current AI-turn quota for the signed-in user (or guest), for the HUD meter. */
export async function getMyQuota(): Promise<QuotaView> {
  const userId = await getUserId()
  return readQuotaView(userId, await isGuest())
}

export async function getPartyTurnQuota(
  sessionId: string,
): Promise<QuotaView & { payer: "you" | "host" }> {
  const userId = await getUserId()
  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, sessionId))
  if (!session) return { ...(await getMyQuota()), payer: "you" }
  const [member] = await db
    .select({ id: players.id })
    .from(players)
    .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))
  if (!member && session.owner_user_id !== userId) return { ...(await getMyQuota()), payer: "you" }

  const seatRows = await db.select({ id: players.id }).from(players).where(eq(players.session_id, sessionId))
  const billedUserId = billableUserId({
    actorUserId: userId,
    ownerUserId: session.owner_user_id,
    seatedPlayers: seatRows.length,
  })
  const [billedUser] = await db.select({ email: user.email }).from(user).where(eq(user.id, billedUserId))
  const quota = await readQuotaView(billedUserId, isAnonymousEmail(billedUser?.email))
  return {
    ...quota,
    payer: billedUserId === userId ? "you" : "host",
  }
}
