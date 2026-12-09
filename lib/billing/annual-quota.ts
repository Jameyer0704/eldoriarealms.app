import "server-only"
import { and, eq, gte, inArray, lt, sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { aiAuditLog, billingEvents, subscription } from "@/lib/db/schema"
import { grantCredits } from "@/lib/billing/quota"
import { aiTurnLimit, monthStartUtc, type Tier } from "@/lib/billing/plans"
import { tierLimits } from "@/lib/billing/tier-limits"
import { isAnnualSubscriptionPlan } from "@/lib/billing/plan-ids"
import { logger } from "@/lib/logger"
import { QUOTA_UNIT_COST } from "@/lib/billing/quota-math"

/**
 * Annual Stripe subscriptions bill once per year (invoice.paid), but Eldoria
 * allowances refill every calendar month. This runs on quota checks: opens each
 * UTC month idempotently and optionally banks rollover turns for eligible tiers.
 */
export async function syncMonthlyQuotaAccess(userId: string, tier: Tier): Promise<void> {
  if (tier === "free") return

  const now = new Date()
  const monthKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`
  const eventId = `quota-month:${userId}:${monthKey}`

  const claim = await db
    .insert(billingEvents)
    .values({ id: eventId, type: "quota.month_opened", processor: "eldoria" })
    .onConflictDoNothing()
    .returning({ id: billingEvents.id })

  if (claim.length === 0) return

  const rows = await db
    .select()
    .from(subscription)
    .where(
      and(
        eq(subscription.referenceId, userId),
        inArray(subscription.status, ["active", "trialing"]),
      ),
    )

  const annual = rows.some((r) => isAnnualSubscriptionPlan(r.plan))
  if (annual) {
    const active = rows.find((r) => isAnnualSubscriptionPlan(r.plan))
    if (active?.periodEnd && active.periodEnd < now) {
      logger.warn("annual_subscription_period_ended", { userId, periodEnd: active.periodEnd })
    } else {
      logger.info("annual_quota_month_opened", { userId, monthKey })
    }
  }

  const rolloverPct = tierLimits(tier).turnRolloverPercent
  if (rolloverPct <= 0) return

  const prevMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1))
  const prevEnd = monthStartUtc(now)
  const limit = aiTurnLimit(tier)
  const [row] = await db
    .select({
      used: sql<number>`coalesce(sum(case
        when ${aiAuditLog.kind} = 'image' then ${QUOTA_UNIT_COST.image}
        when ${aiAuditLog.kind} = 'tts' then ${QUOTA_UNIT_COST.tts}
        when ${aiAuditLog.kind} = 'turn' then ${QUOTA_UNIT_COST.turn}
        else 0 end), 0)::int`,
    })
    .from(aiAuditLog)
    .where(
      and(
        eq(aiAuditLog.user_id, userId),
        gte(aiAuditLog.created_at, prevMonth),
        lt(aiAuditLog.created_at, prevEnd),
      ),
    )

  const used = row?.used ?? 0
  const unused = Math.max(0, limit - used)
  const grant = Math.floor((unused * rolloverPct) / 100)
  if (grant <= 0) return

  const rolloverId = `rollover:${userId}:${monthKey}`
  const inserted = await db
    .insert(billingEvents)
    .values({ id: rolloverId, type: "quota.rollover", processor: "eldoria" })
    .onConflictDoNothing()
    .returning({ id: billingEvents.id })
  if (inserted.length === 0) return

  await grantCredits(userId, grant)
  logger.info("turn_rollover_granted", { userId, grant, monthKey, tier })
}