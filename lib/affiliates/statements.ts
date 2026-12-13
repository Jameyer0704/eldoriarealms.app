import "server-only"
import { and, asc, desc, eq, inArray, isNull, lt, sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import {
  affiliateMonthlyStatements,
  affiliateReferrals,
  affiliateStatementLines,
  affiliates,
  billingRevenueLedger,
} from "@/lib/db/schema"
import { getUserMonthlyAiCostCents, utcMonthRange } from "@/lib/billing/ai-cost-query"
import { getUserMonthlyRevenueSummary } from "@/lib/billing/revenue-ledger"
import {
  clawbackProfitCents,
  computeAffiliateMonthStatement,
  promoteStatementStatus,
  type ReferralStatus,
  type ReferredUserMonthInput,
} from "@/lib/affiliates/commission-engine"

const YEAR_MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/

export function resolveYearMonths(input: string | undefined, now: Date): string[] {
  if (input && YEAR_MONTH_RE.test(input)) return [input]
  const y = now.getUTCFullYear()
  const m = now.getUTCMonth()
  const current = `${y}-${String(m + 1).padStart(2, "0")}`
  const prevAnchor = new Date(Date.UTC(y, m, 1))
  prevAnchor.setUTCMonth(prevAnchor.getUTCMonth() - 1)
  const prev = `${prevAnchor.getUTCFullYear()}-${String(prevAnchor.getUTCMonth() + 1).padStart(2, "0")}`
  return [prev, current]
}

async function userHasEverPaidBefore(userId: string, before: Date): Promise<boolean> {
  const [row] = await db
    .select({ id: billingRevenueLedger.id })
    .from(billingRevenueLedger)
    .where(
      and(
        eq(billingRevenueLedger.userId, userId),
        eq(billingRevenueLedger.eventType, "charge"),
        lt(billingRevenueLedger.occurredAt, before),
      ),
    )
    .limit(1)
  return !!row
}

async function previousCarryOut(
  affiliateId: string,
  userId: string,
  yearMonth: string,
): Promise<number> {
  const rows = await db
    .select({
      carry: affiliateStatementLines.carryForwardOutCents,
      ym: affiliateMonthlyStatements.yearMonth,
    })
    .from(affiliateStatementLines)
    .innerJoin(
      affiliateMonthlyStatements,
      eq(affiliateStatementLines.statementId, affiliateMonthlyStatements.id),
    )
    .where(
      and(
        eq(affiliateMonthlyStatements.affiliateId, affiliateId),
        eq(affiliateStatementLines.referredUserId, userId),
        lt(affiliateMonthlyStatements.yearMonth, yearMonth),
      ),
    )
    .orderBy(desc(affiliateMonthlyStatements.yearMonth))
    .limit(1)
  return rows[0]?.carry ?? 0
}

async function openClawbackCents(
  affiliateId: string,
  userId: string,
): Promise<number> {
  const rows = await db
    .select({ claw: affiliateStatementLines.clawbackProfitCents })
    .from(affiliateStatementLines)
    .innerJoin(
      affiliateMonthlyStatements,
      eq(affiliateStatementLines.statementId, affiliateMonthlyStatements.id),
    )
    .where(
      and(
        eq(affiliateMonthlyStatements.affiliateId, affiliateId),
        eq(affiliateStatementLines.referredUserId, userId),
        isNull(affiliateStatementLines.payoutId),
        inArray(affiliateMonthlyStatements.status, ["pending", "payable"]),
      ),
    )
    .orderBy(asc(affiliateMonthlyStatements.yearMonth))
    .limit(1)
  return rows[0]?.claw ?? 0
}

async function recomputeAffiliateMonth(
  affiliate: typeof affiliates.$inferSelect,
  yearMonth: string,
  now: Date,
): Promise<{ promoted: boolean; clawbacks: number }> {
  let promoted = false
  let clawbacks = 0
  const { end } = utcMonthRange(yearMonth)

  const referrals = await db
    .select()
    .from(affiliateReferrals)
    .where(eq(affiliateReferrals.affiliateId, affiliate.id))

  const users: ReferredUserMonthInput[] = []
  for (const ref of referrals) {
    const [rev, ai] = await Promise.all([
      getUserMonthlyRevenueSummary(ref.referredUserId, yearMonth),
      getUserMonthlyAiCostCents(ref.referredUserId, yearMonth),
    ])
    const hasEverPaid = await userHasEverPaidBefore(ref.referredUserId, end)
    const carryIn = await previousCarryOut(affiliate.id, ref.referredUserId, yearMonth)
    const claw = await openClawbackCents(affiliate.id, ref.referredUserId)
    users.push({
      referredUserId: ref.referredUserId,
      status: ref.status as ReferralStatus,
      attributedAt: ref.attributedAt,
      attributionExpiresAt: ref.attributionExpiresAt,
      hasEverPaid,
      grossExTaxCents: rev.grossExTaxCents,
      stripeFeeCents: rev.stripeFeeCents,
      refundCents: rev.refundCents,
      disputeCents: rev.disputeCents,
      disputeFeeCents: rev.disputeFeeCents,
      aiCostCents: ai,
      carryForwardInCents: carryIn,
      clawbackProfitCents: claw,
    })
  }

  const draft = computeAffiliateMonthStatement({
    yearMonth,
    commissionRateBps: affiliate.commissionRateBps,
    users,
  })

  const [existing] = await db
    .select()
    .from(affiliateMonthlyStatements)
    .where(
      and(eq(affiliateMonthlyStatements.affiliateId, affiliate.id), eq(affiliateMonthlyStatements.yearMonth, yearMonth)),
    )
    .limit(1)

  if (existing && (existing.status === "paid" || existing.status === "clawed_back")) {
    const storedLines = await db
      .select()
      .from(affiliateStatementLines)
      .where(eq(affiliateStatementLines.statementId, existing.id))

    let anyClaw = false
    for (const stored of storedLines) {
      const fresh = draft.lines.find((l) => l.referredUserId === stored.referredUserId)
      if (!fresh) continue
      const delta = clawbackProfitCents(stored.netProfitCents, fresh.netProfitCents)
      if (delta < 0) {
        const assigned = await assignClawbackToOpenLine(affiliate.id, stored.referredUserId, delta)
        if (assigned) {
          clawbacks += 1
          anyClaw = true
        }
      }
    }
    if (anyClaw && existing.status === "paid") {
      await db
        .update(affiliateMonthlyStatements)
        .set({ status: "clawed_back" })
        .where(eq(affiliateMonthlyStatements.id, existing.id))
    }
    return { promoted: false, clawbacks }
  }

  await db.transaction(async (tx) => {
    let statementId = existing?.id
    const priorStatus = existing?.status ?? "pending"
    const nextStatus = promoteStatementStatus(
      (priorStatus as "pending" | "payable") ?? "pending",
      draft.eligibleForPayoutAt,
      now,
    )
    if (existing && priorStatus === "pending" && nextStatus === "payable") promoted = true

    if (statementId) {
      await tx
        .update(affiliateMonthlyStatements)
        .set({
          activeReferredUsers: draft.activeReferredUsers,
          grossExTaxCents: draft.grossExTaxCents,
          stripeFeeCents: draft.stripeFeeCents,
          refundCents: draft.refundCents,
          disputeCents: draft.disputeCents,
          disputeFeeCents: draft.disputeFeeCents,
          aiCostCents: draft.aiCostCents,
          netProfitCents: draft.netProfitCents,
          carryForwardInCents: draft.carryForwardInCents,
          carryForwardOutCents: draft.carryForwardOutCents,
          commissionCents: draft.commissionCents,
          status: nextStatus,
          eligibleForPayoutAt: draft.eligibleForPayoutAt,
          computedAt: now,
        })
        .where(eq(affiliateMonthlyStatements.id, statementId))
    } else {
      statementId = crypto.randomUUID()
      await tx.insert(affiliateMonthlyStatements).values({
        id: statementId,
        affiliateId: affiliate.id,
        yearMonth,
        activeReferredUsers: draft.activeReferredUsers,
        grossExTaxCents: draft.grossExTaxCents,
        stripeFeeCents: draft.stripeFeeCents,
        refundCents: draft.refundCents,
        disputeCents: draft.disputeCents,
        disputeFeeCents: draft.disputeFeeCents,
        aiCostCents: draft.aiCostCents,
        netProfitCents: draft.netProfitCents,
        carryForwardInCents: draft.carryForwardInCents,
        carryForwardOutCents: draft.carryForwardOutCents,
        commissionCents: draft.commissionCents,
        status: nextStatus,
        eligibleForPayoutAt: draft.eligibleForPayoutAt,
        computedAt: now,
      })
      if (nextStatus === "payable") promoted = true
    }

    const lockedByPayout = new Set(
      (
        await tx
          .select({ referredUserId: affiliateStatementLines.referredUserId })
          .from(affiliateStatementLines)
          .where(
            and(
              eq(affiliateStatementLines.statementId, statementId!),
              sql`${affiliateStatementLines.payoutId} IS NOT NULL`,
            ),
          )
      ).map((r) => r.referredUserId),
    )

    await tx
      .delete(affiliateStatementLines)
      .where(
        and(eq(affiliateStatementLines.statementId, statementId!), isNull(affiliateStatementLines.payoutId)),
      )

    for (const line of draft.lines) {
      if (lockedByPayout.has(line.referredUserId)) continue
      await tx.insert(affiliateStatementLines).values({
        statementId: statementId!,
        referredUserId: line.referredUserId,
        grossExTaxCents: line.grossExTaxCents,
        stripeFeeCents: line.stripeFeeCents,
        refundCents: line.refundCents,
        disputeCents: line.disputeCents,
        disputeFeeCents: line.disputeFeeCents,
        aiCostCents: line.aiCostCents,
        aiCostAppliedCents: line.aiCostAppliedCents,
        freeTierCapApplied: line.freeTierCapApplied,
        netProfitCents: line.netProfitCents,
        carryForwardInCents: line.carryForwardInCents,
        carryForwardOutCents: line.carryForwardOutCents,
        clawbackProfitCents: line.clawbackProfitCents,
        commissionCents: line.commissionCents,
        inclusion: line.inclusion,
      })
    }
  })

  return { promoted, clawbacks }
}

async function assignClawbackToOpenLine(
  affiliateId: string,
  userId: string,
  delta: number,
): Promise<boolean> {
  const rows = await db
    .select({ lineId: affiliateStatementLines.id, claw: affiliateStatementLines.clawbackProfitCents })
    .from(affiliateStatementLines)
    .innerJoin(
      affiliateMonthlyStatements,
      eq(affiliateStatementLines.statementId, affiliateMonthlyStatements.id),
    )
    .where(
      and(
        eq(affiliateMonthlyStatements.affiliateId, affiliateId),
        eq(affiliateStatementLines.referredUserId, userId),
        isNull(affiliateStatementLines.payoutId),
        inArray(affiliateMonthlyStatements.status, ["pending", "payable"]),
      ),
    )
    .orderBy(asc(affiliateMonthlyStatements.yearMonth))
    .limit(1)

  const target = rows[0]
  if (!target) return false
  if (target.claw === delta) return false
  await db
    .update(affiliateStatementLines)
    .set({ clawbackProfitCents: delta })
    .where(eq(affiliateStatementLines.id, target.lineId))
  return true
}

export async function recomputeAffiliateMonths(input: {
  yearMonths: string[]
  now?: Date
}): Promise<{ affiliates: number; promoted: number; clawbacks: number }> {
  const now = input.now ?? new Date()
  const affiliateRows = await db
    .select()
    .from(affiliates)
    .where(inArray(affiliates.status, ["active", "paused"]))

  let promoted = 0
  let clawbacks = 0
  for (const aff of affiliateRows) {
    for (const ym of input.yearMonths) {
      const result = await recomputeAffiliateMonth(aff, ym, now)
      if (result.promoted) promoted += 1
      clawbacks += result.clawbacks
    }
  }
  return { affiliates: affiliateRows.length, promoted, clawbacks }
}