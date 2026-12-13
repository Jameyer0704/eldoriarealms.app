import "server-only"
import { and, eq, inArray, sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import {
  affiliateAuditLog,
  affiliateMonthlyStatements,
  affiliatePayouts,
  affiliateReferrals,
  affiliateStatementLines,
  affiliates,
} from "@/lib/db/schema"
import {
  computeWithdrawableBalanceCents,
  perUserUnreservedWithdrawableCents,
  type BalanceLine,
  type StatementStatus,
} from "@/lib/affiliates/commission-engine"
import { MIN_PAYOUT_CENTS } from "@/lib/affiliates/constants"

async function balanceLinesForAffiliate(affiliateId: string): Promise<BalanceLine[]> {
  const rows = await db
    .select({
      referredUserId: affiliateStatementLines.referredUserId,
      yearMonth: affiliateMonthlyStatements.yearMonth,
      statementStatus: affiliateMonthlyStatements.status,
      commissionCents: affiliateStatementLines.commissionCents,
      carryForwardOutCents: affiliateStatementLines.carryForwardOutCents,
      payoutId: affiliateStatementLines.payoutId,
    })
    .from(affiliateStatementLines)
    .innerJoin(
      affiliateMonthlyStatements,
      eq(affiliateStatementLines.statementId, affiliateMonthlyStatements.id),
    )
    .where(eq(affiliateMonthlyStatements.affiliateId, affiliateId))

  return rows.map((r) => ({
    referredUserId: r.referredUserId,
    yearMonth: r.yearMonth,
    statementStatus: r.statementStatus as StatementStatus,
    commissionCents: r.commissionCents,
    carryForwardOutCents: r.carryForwardOutCents,
    payoutId: r.payoutId,
  }))
}

async function reservedOrPaidCents(affiliateId: string): Promise<number> {
  const [row] = await db
    .select({
      total: sql<number>`coalesce(sum(${affiliatePayouts.amountCents}), 0)::int`,
    })
    .from(affiliatePayouts)
    .where(
      and(
        eq(affiliatePayouts.affiliateId, affiliateId),
        inArray(affiliatePayouts.status, ["pending_approval", "approved", "paid"]),
      ),
    )
  return row?.total ?? 0
}

export async function getWithdrawableBalanceCents(affiliateId: string, commissionRateBps: number): Promise<number> {
  const lines = await balanceLinesForAffiliate(affiliateId)
  const reserved = await reservedOrPaidCents(affiliateId)
  return computeWithdrawableBalanceCents({
    lines,
    commissionRateBps,
    reservedOrPaidCents: reserved,
  })
}

export async function requestAffiliatePayout(
  userId: string,
): Promise<
  | { ok: true; payoutId: string; amountCents: number; status: "pending_approval" }
  | { ok: false; error: string; status: number; balanceCents?: number }
> {
  const [affiliate] = await db.select().from(affiliates).where(eq(affiliates.userId, userId)).limit(1)
  if (!affiliate || affiliate.status !== "active") {
    return { ok: false, error: "affiliate_inactive", status: 403 }
  }
  if (affiliate.w9Status === "missing") {
    return { ok: false, error: "tax_form_required", status: 422 }
  }
  if (!affiliate.payoutMethod || !affiliate.payoutHandle) {
    return { ok: false, error: "payout_method_required", status: 422 }
  }

  const [open] = await db
    .select({ id: affiliatePayouts.id })
    .from(affiliatePayouts)
    .where(
      and(
        eq(affiliatePayouts.affiliateId, affiliate.id),
        inArray(affiliatePayouts.status, ["pending_approval", "approved"]),
      ),
    )
    .limit(1)
  if (open) return { ok: false, error: "payout_open", status: 409 }

  const balance = await getWithdrawableBalanceCents(affiliate.id, affiliate.commissionRateBps)
  if (balance < MIN_PAYOUT_CENTS) {
    return {
      ok: false,
      error: "below_minimum",
      status: 422,
      balanceCents: balance,
    }
  }

  const lineRows = await balanceLinesForAffiliate(affiliate.id)
  const positiveUsers = [...perUserUnreservedWithdrawableCents(lineRows, affiliate.commissionRateBps).entries()]
    .filter(([, cents]) => cents > 0)
    .map(([userId]) => userId)

  const payoutId = crypto.randomUUID()
  await db.transaction(async (tx) => {
    await tx.insert(affiliatePayouts).values({
      id: payoutId,
      affiliateId: affiliate.id,
      amountCents: balance,
      method: affiliate.payoutMethod!,
      payoutHandle: affiliate.payoutHandle!,
      status: "pending_approval",
    })

    const payableLines =
      positiveUsers.length === 0
        ? []
        : await tx
            .select({ lineId: affiliateStatementLines.id })
            .from(affiliateStatementLines)
            .innerJoin(
              affiliateMonthlyStatements,
              eq(affiliateStatementLines.statementId, affiliateMonthlyStatements.id),
            )
            .where(
              and(
                eq(affiliateMonthlyStatements.affiliateId, affiliate.id),
                eq(affiliateMonthlyStatements.status, "payable"),
                sql`${affiliateStatementLines.payoutId} IS NULL`,
                sql`${affiliateStatementLines.commissionCents} > 0`,
                inArray(affiliateStatementLines.referredUserId, positiveUsers),
              ),
            )

    for (const row of payableLines) {
      await tx
        .update(affiliateStatementLines)
        .set({ payoutId })
        .where(eq(affiliateStatementLines.id, row.lineId))
    }

    await tx.insert(affiliateAuditLog).values({
      affiliateId: affiliate.id,
      actorUserId: userId,
      action: "payout_requested",
      detail: JSON.stringify({ payoutId, amountCents: balance }),
    })
  })

  return { ok: true, payoutId, amountCents: balance, status: "pending_approval" }
}

export async function decideAffiliatePayout(input: {
  payoutId: string
  adminUserId: string
  action: "approve" | "mark_paid" | "reject"
  referenceNote?: string
}): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  const [payout] = await db
    .select()
    .from(affiliatePayouts)
    .where(eq(affiliatePayouts.id, input.payoutId))
    .limit(1)
  if (!payout) return { ok: false, error: "not_found", status: 404 }

  const note = input.referenceNote?.trim() ?? ""

  if (input.action === "approve") {
    if (payout.status !== "pending_approval") return { ok: false, error: "invalid_transition", status: 409 }
    await db
      .update(affiliatePayouts)
      .set({
        status: "approved",
        approvedByUserId: input.adminUserId,
        approvedAt: new Date(),
      })
      .where(eq(affiliatePayouts.id, payout.id))
    await db.insert(affiliateAuditLog).values({
      affiliateId: payout.affiliateId,
      actorUserId: input.adminUserId,
      action: "payout_approve",
      detail: payout.id,
    })
    return { ok: true }
  }

  if (input.action === "mark_paid") {
    if (payout.status !== "approved") return { ok: false, error: "invalid_transition", status: 409 }
    if (note.length < 1 || note.length > 500) return { ok: false, error: "reference_required", status: 422 }
    await db
      .update(affiliatePayouts)
      .set({
        status: "paid",
        paidAt: new Date(),
        referenceNote: note,
      })
      .where(eq(affiliatePayouts.id, payout.id))
    await db.insert(affiliateAuditLog).values({
      affiliateId: payout.affiliateId,
      actorUserId: input.adminUserId,
      action: "payout_paid",
      detail: note,
    })
    await markStatementsPaidForPayout(payout.id)
    return { ok: true }
  }

  if (input.action === "reject") {
    if (payout.status !== "pending_approval" && payout.status !== "approved") {
      return { ok: false, error: "invalid_transition", status: 409 }
    }
    await db.transaction(async (tx) => {
      await tx
        .update(affiliatePayouts)
        .set({ status: "rejected" })
        .where(eq(affiliatePayouts.id, payout.id))
      await tx
        .update(affiliateStatementLines)
        .set({ payoutId: null })
        .where(eq(affiliateStatementLines.payoutId, payout.id))
      await tx.insert(affiliateAuditLog).values({
        affiliateId: payout.affiliateId,
        actorUserId: input.adminUserId,
        action: "payout_reject",
        detail: payout.id,
      })
    })
    return { ok: true }
  }

  return { ok: false, error: "invalid_transition", status: 409 }
}

export async function refreshStatementPaidStatus(statementId: string): Promise<void> {
  const positive = await db
    .select({
      payoutStatus: affiliatePayouts.status,
    })
    .from(affiliateStatementLines)
    .leftJoin(affiliatePayouts, eq(affiliateStatementLines.payoutId, affiliatePayouts.id))
    .where(
      and(
        eq(affiliateStatementLines.statementId, statementId),
        sql`${affiliateStatementLines.commissionCents} > 0`,
      ),
    )

  if (positive.length === 0) return
  if (!positive.every((row) => row.payoutStatus === "paid")) return

  await db
    .update(affiliateMonthlyStatements)
    .set({ status: "paid" })
    .where(
      and(
        eq(affiliateMonthlyStatements.id, statementId),
        inArray(affiliateMonthlyStatements.status, ["pending", "payable"]),
      ),
    )
}

async function markStatementsPaidForPayout(payoutId: string): Promise<void> {
  const statementIds = await db
    .selectDistinct({ statementId: affiliateStatementLines.statementId })
    .from(affiliateStatementLines)
    .where(eq(affiliateStatementLines.payoutId, payoutId))

  for (const { statementId } of statementIds) {
    await refreshStatementPaidStatus(statementId)
  }
}

export async function updateAffiliateAdmin(input: {
  affiliateId: string
  adminUserId: string
  action: string
  termMonths?: number | null
  commissionRateBps?: number
  parentAffiliateId?: string | null
  w9Status?: "missing" | "received" | "not_required"
  referralId?: string
}): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  const [affiliate] = await db.select().from(affiliates).where(eq(affiliates.id, input.affiliateId)).limit(1)
  if (!affiliate) return { ok: false, error: "not_found", status: 404 }

  const patch: Partial<typeof affiliates.$inferInsert> = {
    updatedAt: new Date(),
  }
  if (input.w9Status) patch.w9Status = input.w9Status

  switch (input.action) {
    case "approve":
      if (affiliate.status !== "pending" && affiliate.status !== "paused") {
        return { ok: false, error: "invalid_transition", status: 409 }
      }
      patch.status = "active"
      break
    case "activate":
      patch.status = "active"
      break
    case "pause":
      patch.status = "paused"
      break
    case "ban":
      patch.status = "banned"
      await db
        .update(affiliateReferrals)
        .set({ status: "flagged_fraud", fraudReason: "affiliate_banned" })
        .where(
          and(eq(affiliateReferrals.affiliateId, affiliate.id), eq(affiliateReferrals.status, "active")),
        )
      break
    case "make_director": {
      if (input.termMonths !== undefined && input.termMonths !== null) {
        if (!Number.isInteger(input.termMonths) || input.termMonths < 1) {
          return { ok: false, error: "invalid_term", status: 422 }
        }
      }
      if (input.commissionRateBps !== undefined) {
        if (
          !Number.isInteger(input.commissionRateBps) ||
          input.commissionRateBps < 0 ||
          input.commissionRateBps > 10000
        ) {
          return { ok: false, error: "invalid_rate", status: 422 }
        }
      }
      if (input.parentAffiliateId) {
        if (input.parentAffiliateId === affiliate.id) {
          return { ok: false, error: "invalid_parent", status: 422 }
        }
        const [parent] = await db
          .select({ id: affiliates.id, tier: affiliates.tier })
          .from(affiliates)
          .where(eq(affiliates.id, input.parentAffiliateId))
          .limit(1)
        if (!parent || parent.tier !== "director") {
          return { ok: false, error: "invalid_parent", status: 422 }
        }
      }
      patch.tier = "director"
      if (input.termMonths !== undefined) patch.termMonths = input.termMonths
      if (input.commissionRateBps !== undefined) patch.commissionRateBps = input.commissionRateBps
      if (input.parentAffiliateId !== undefined) patch.parentAffiliateId = input.parentAffiliateId
      break
    }
    case "clear_fraud": {
      if (!input.referralId) return { ok: false, error: "referral_required", status: 422 }
      if (input.w9Status) patch.w9Status = input.w9Status
      await db.update(affiliates).set(patch).where(eq(affiliates.id, affiliate.id))
      await db
        .update(affiliateReferrals)
        .set({ status: "active", fraudReason: null })
        .where(
          and(
            eq(affiliateReferrals.id, input.referralId),
            eq(affiliateReferrals.affiliateId, affiliate.id),
            eq(affiliateReferrals.status, "flagged_fraud"),
          ),
        )
      await db.insert(affiliateAuditLog).values({
        affiliateId: affiliate.id,
        actorUserId: input.adminUserId,
        action: "clear_fraud",
        detail: input.referralId,
      })
      return { ok: true }
    }
    default:
      return { ok: false, error: "unknown_action", status: 400 }
  }

  await db.update(affiliates).set(patch).where(eq(affiliates.id, affiliate.id))
  await db.insert(affiliateAuditLog).values({
    affiliateId: affiliate.id,
    actorUserId: input.adminUserId,
    action: input.action,
    detail: JSON.stringify(patch),
  })
  return { ok: true }
}