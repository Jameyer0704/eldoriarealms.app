import "server-only"
import { and, count, eq, gte, inArray } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { aiAuditLog, subscription } from "@/lib/db/schema"
import { logger } from "@/lib/logger"
import { aiTurnLimit, monthStartUtc, resolveTier, type Tier } from "./plans"

export interface QuotaStatus {
  allowed: boolean
  tier: Tier
  used: number
  /** Monthly limit; Infinity for unlimited. */
  limit: number
}

/** The user's active/trialing subscription row, if any (highest tier wins). */
export async function getActiveSubscription(userId: string) {
  const rows = await db
    .select()
    .from(subscription)
    .where(
      and(
        eq(subscription.referenceId, userId),
        inArray(subscription.status, ["active", "trialing"]),
      ),
    )
  if (rows.length === 0) return null
  const tier = resolveTier(rows)
  return rows.find((r) => r.plan === tier) ?? rows[0]
}

/** Effective subscription tier for a user ("free" when none active). */
export async function getUserTier(userId: string): Promise<Tier> {
  const rows = await db
    .select({ plan: subscription.plan, status: subscription.status })
    .from(subscription)
    .where(
      and(
        eq(subscription.referenceId, userId),
        inArray(subscription.status, ["active", "trialing"]),
      ),
    )
  return resolveTier(rows)
}

/**
 * Check the user's AI-turn quota for the current calendar month.
 * Fails open on database errors: gameplay must not brick on a metering bug.
 */
export async function checkAiQuota(userId: string): Promise<QuotaStatus> {
  try {
    const tier = await getUserTier(userId)
    const limit = aiTurnLimit(tier)
    if (!Number.isFinite(limit)) {
      return { allowed: true, tier, used: 0, limit }
    }
    const [row] = await db
      .select({ used: count() })
      .from(aiAuditLog)
      .where(and(eq(aiAuditLog.user_id, userId), gte(aiAuditLog.created_at, monthStartUtc())))
    const used = row?.used ?? 0
    return { allowed: used < limit, tier, used, limit }
  } catch (err) {
    logger.error("quota_check_failed", { userId, err: String(err) })
    return { allowed: true, tier: "free", used: 0, limit: aiTurnLimit("free") }
  }
}
