import "server-only"
import { and, eq, gte, inArray, lt } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { aiAuditLog, affiliateReferrals, billingRevenueLedger, subscription } from "@/lib/db/schema"
import { utcMonthRange } from "@/lib/billing/ai-cost-query"
import { resolveTier } from "@/lib/billing/plans"
import {
  allocateUserMonth,
  foldRevenueRows,
  rollupCohorts,
  type FoldedRevenue,
  type MarginCohort,
  type MarginContentMode,
  type MarginTier,
  type MarginSource,
} from "@/lib/billing/margin-cohorts"

export interface MarginTotals {
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
  aiCostCents: number
  netProfitCents: number
  grossMarginBps: number | null
  negative: boolean
}

export interface MarginDashboard {
  yearMonth: string
  cohorts: MarginCohort[]
  totals: MarginTotals | null
}

function parseContentMode(raw: string | null): MarginContentMode {
  if (raw === "mature" || raw === "standard") return raw
  return "unattributed"
}

function tierLabel(resolveResult: ReturnType<typeof resolveTier>, gross: number): MarginTier {
  if (resolveResult === "free" && gross > 0) return "pack"
  return resolveResult
}

export async function loadMarginDashboard(yearMonth: string): Promise<MarginDashboard> {
  const { start, end } = utcMonthRange(yearMonth)

  const ledgerRows = await db
    .select()
    .from(billingRevenueLedger)
    .where(
      and(
        eq(billingRevenueLedger.currency, "usd"),
        gte(billingRevenueLedger.occurredAt, start),
        lt(billingRevenueLedger.occurredAt, end),
      ),
    )

  const ledgerByUser = new Map<string, FoldedRevenue>()
  const userIds = new Set<string>()

  for (const row of ledgerRows) {
    if (!row.userId) continue
    userIds.add(row.userId)
    const existing = ledgerByUser.get(row.userId)
    const folded = foldRevenueRows([
      {
        eventType: row.eventType,
        grossCents: row.grossCents,
        taxCents: row.taxCents,
        stripeFeeCents: row.stripeFeeCents,
      },
    ])
    if (!existing) {
      ledgerByUser.set(row.userId, folded)
    } else {
      existing.grossExTaxCents += folded.grossExTaxCents
      existing.stripeFeeCents += folded.stripeFeeCents
      existing.refundCents += folded.refundCents
      existing.disputeCents += folded.disputeCents
      existing.disputeFeeCents += folded.disputeFeeCents
    }
  }

  const auditRows = await db
    .select({
      userId: aiAuditLog.user_id,
      contentMode: aiAuditLog.content_mode,
      microcents: aiAuditLog.estimated_cost_microcents,
    })
    .from(aiAuditLog)
    .where(and(gte(aiAuditLog.created_at, start), lt(aiAuditLog.created_at, end)))

  const aiByUser = new Map<string, Partial<Record<MarginContentMode, number>>>()
  for (const row of auditRows) {
    if (!row.userId) continue
    userIds.add(row.userId)
    const mode = parseContentMode(row.contentMode)
    const bucket = aiByUser.get(row.userId) ?? {}
    bucket[mode] = (bucket[mode] ?? 0) + (row.microcents ?? 0)
    aiByUser.set(row.userId, bucket)
  }

  const ids = [...userIds]
  const subByUser = new Map<string, Array<{ plan: string; status: string }>>()
  if (ids.length > 0) {
    const subs = await db
      .select({ plan: subscription.plan, status: subscription.status, userId: subscription.referenceId })
      .from(subscription)
      .where(inArray(subscription.referenceId, ids))
    for (const sub of subs) {
      const list = subByUser.get(sub.userId) ?? []
      list.push({ plan: sub.plan, status: sub.status })
      subByUser.set(sub.userId, list)
    }
  }

  const affiliateSet = new Set<string>()
  if (ids.length > 0) {
    const refs = await db
      .select({ userId: affiliateReferrals.referredUserId })
      .from(affiliateReferrals)
      .where(inArray(affiliateReferrals.referredUserId, ids))
    for (const r of refs) affiliateSet.add(r.userId)
  }

  const cohortRows: MarginCohort[] = []
  for (const userId of ids) {
    const folded = ledgerByUser.get(userId) ?? {
      grossExTaxCents: 0,
      stripeFeeCents: 0,
      refundCents: 0,
      disputeCents: 0,
      disputeFeeCents: 0,
    }
    const tier = tierLabel(resolveTier(subByUser.get(userId) ?? []), folded.grossExTaxCents)
    const source: MarginSource = affiliateSet.has(userId) ? "affiliate" : "organic"
    cohortRows.push(
      ...allocateUserMonth({
        userId,
        tier,
        source,
        grossExTaxCents: folded.grossExTaxCents,
        stripeFeeCents: folded.stripeFeeCents,
        refundCents: folded.refundCents,
        disputeCents: folded.disputeCents,
        disputeFeeCents: folded.disputeFeeCents,
        aiMicrocentsByMode: aiByUser.get(userId) ?? {},
      }),
    )
  }

  const cohorts = rollupCohorts(cohortRows).sort((a, b) => a.netProfitCents - b.netProfitCents)

  if (cohorts.length === 0) {
    return { yearMonth, cohorts: [], totals: null }
  }

  const totals: MarginTotals = {
    grossExTaxCents: 0,
    stripeFeeCents: 0,
    refundCents: 0,
    disputeCents: 0,
    disputeFeeCents: 0,
    aiCostCents: 0,
    netProfitCents: 0,
    grossMarginBps: null,
    negative: false,
  }
  for (const c of cohorts) {
    totals.grossExTaxCents += c.grossExTaxCents
    totals.stripeFeeCents += c.stripeFeeCents
    totals.refundCents += c.refundCents
    totals.disputeCents += c.disputeCents
    totals.disputeFeeCents += c.disputeFeeCents
    totals.aiCostCents += c.aiCostCents
    totals.netProfitCents += c.netProfitCents
  }
  totals.grossMarginBps =
    totals.grossExTaxCents !== 0
      ? Math.round((totals.netProfitCents * 10000) / totals.grossExTaxCents)
      : null
  totals.negative = totals.netProfitCents < 0

  return { yearMonth, cohorts, totals }
}