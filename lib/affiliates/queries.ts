import { and, count, eq, inArray, sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import {
  affiliateClicks,
  affiliateMonthlyStatements,
  affiliatePayouts,
  affiliateReferrals,
  affiliateStatementLines,
  affiliates,
  billingRevenueLedger,
} from "@/lib/db/schema"
import { hashAffiliateSignal } from "@/lib/affiliates/hash"
import { MIN_PAYOUT_CENTS } from "@/lib/affiliates/constants"
import { computeWithdrawableBalanceCents, type BalanceLine, type StatementStatus } from "@/lib/affiliates/commission-engine"
import { getWithdrawableBalanceCents } from "@/lib/affiliates/payouts"
import { affiliatePepper } from "@/lib/affiliates/pepper"

export interface AffiliateDashboard {
  code: string
  tier: "standard" | "director"
  status: "pending" | "active" | "paused" | "banned"
  referralPath: string
  clicks: number
  signups: number
  paidConversions: number
  pendingCents: number
  payableCents: number
  lifetimePaidCents: number
  w9Status: "missing" | "received" | "not_required"
  payoutMethod: string | null
  minPayoutCents: typeof MIN_PAYOUT_CENTS
  months: AffiliateMonthRow[]
  payouts: AffiliatePayoutRow[]
  campaigns: { campaign: string; clicks: number; signups: number; commissionCents: number }[]
  team?: DirectorTeamRow[]
}

export interface AffiliateMonthRow {
  yearMonth: string
  status: StatementStatus
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
  aiCostCents: number
  netProfitCents: number
  commissionCents: number
  players: {
    label: string
    grossExTaxCents: number
    processingCents: number
    aiCostCents: number
    netProfitCents: number
    commissionCents: number
    carryForwardOutCents: number
    freeTierCapApplied: boolean
  }[]
}

export interface AffiliatePayoutRow {
  id: string
  amountCents: number
  status: string
  requestedAt: Date
  referenceNote: string | null
}

export interface DirectorTeamRow {
  code: string
  status: "pending" | "active" | "paused" | "banned"
  clicks: number
  signups: number
  paidConversions: number
  commissionCents: number
}

export function playerLabel(referredUserId: string, pepper: string): string {
  const short = hashAffiliateSignal("ua", referredUserId, pepper).slice(0, 4)
  return `Player · ${short}`
}

export interface DashboardBuildInput {
  code: string
  tier: "standard" | "director"
  status: AffiliateDashboard["status"]
  origin: string
  w9Status: AffiliateDashboard["w9Status"]
  payoutMethod: string | null
  clicks: number
  referrals: {
    id: string
    referredUserId: string
    status: string
    campaign: string | null
    revoked: boolean
    paid: boolean
  }[]
  statements: {
    yearMonth: string
    status: StatementStatus
    grossExTaxCents?: number
    stripeFeeCents?: number
    refundCents?: number
    disputeCents?: number
    disputeFeeCents?: number
    aiCostCents?: number
    netProfitCents?: number
    commissionCents?: number
    lines: {
      referredUserId: string
      grossExTaxCents: number
      stripeFeeCents: number
      refundCents: number
      disputeCents: number
      disputeFeeCents: number
      aiCostAppliedCents: number
      netProfitCents: number
      commissionCents: number
      carryForwardOutCents: number
      freeTierCapApplied: boolean
      payoutId: string | null
      statementStatus: StatementStatus
    }[]
  }[]
  payouts: AffiliatePayoutRow[]
  reservedOrPaidCents: number
  commissionRateBps: number
  pepper: string
  campaigns?: AffiliateDashboard["campaigns"]
  team?: DirectorTeamRow[]
}

function sumLines<T extends keyof DashboardBuildInput["statements"][0]["lines"][0]>(
  lines: DashboardBuildInput["statements"][0]["lines"],
  key: T,
): number {
  return lines.reduce((acc, l) => acc + (l[key] as number), 0)
}

export function toAffiliateDashboard(input: DashboardBuildInput): AffiliateDashboard {
  const signups = input.referrals.filter((r) => !r.revoked).length
  const paidConversions = input.referrals.filter((r) => !r.revoked && r.paid).length

  const months: AffiliateMonthRow[] = input.statements.map((s) => ({
    yearMonth: s.yearMonth,
    status: s.status,
    grossExTaxCents: s.grossExTaxCents ?? sumLines(s.lines, "grossExTaxCents"),
    stripeFeeCents: s.stripeFeeCents ?? sumLines(s.lines, "stripeFeeCents"),
    refundCents: s.refundCents ?? sumLines(s.lines, "refundCents"),
    disputeCents: s.disputeCents ?? sumLines(s.lines, "disputeCents"),
    disputeFeeCents: s.disputeFeeCents ?? sumLines(s.lines, "disputeFeeCents"),
    aiCostCents: s.aiCostCents ?? sumLines(s.lines, "aiCostAppliedCents"),
    netProfitCents: s.netProfitCents ?? sumLines(s.lines, "netProfitCents"),
    commissionCents: s.commissionCents ?? sumLines(s.lines, "commissionCents"),
    players: s.lines.map((l) => ({
      label: playerLabel(l.referredUserId, input.pepper),
      grossExTaxCents: l.grossExTaxCents,
      processingCents: l.stripeFeeCents + l.refundCents + l.disputeCents + l.disputeFeeCents,
      aiCostCents: l.aiCostAppliedCents,
      netProfitCents: l.netProfitCents,
      commissionCents: l.commissionCents,
      carryForwardOutCents: l.carryForwardOutCents,
      freeTierCapApplied: l.freeTierCapApplied,
    })),
  }))

  const balanceLines: BalanceLine[] = []
  for (const s of input.statements) {
    for (const l of s.lines) {
      balanceLines.push({
        referredUserId: l.referredUserId,
        yearMonth: s.yearMonth,
        statementStatus: l.statementStatus,
        commissionCents: l.commissionCents,
        carryForwardOutCents: l.carryForwardOutCents,
        payoutId: l.payoutId,
      })
    }
  }

  const pendingCents = input.statements
    .filter((s) => s.status === "pending")
    .reduce((acc, s) => acc + (s.commissionCents ?? sumLines(s.lines, "commissionCents")), 0)

  const rawPayable = computeWithdrawableBalanceCents({
    lines: balanceLines,
    commissionRateBps: input.commissionRateBps,
    reservedOrPaidCents: input.reservedOrPaidCents,
  })
  const payableCents = Math.max(0, rawPayable)

  const lifetimePaidCents = input.payouts
    .filter((p) => p.status === "paid")
    .reduce((acc, p) => acc + p.amountCents, 0)

  return {
    code: input.code,
    tier: input.tier,
    status: input.status,
    referralPath: `${input.origin}/r/${input.code}`,
    clicks: input.clicks,
    signups,
    paidConversions,
    pendingCents,
    payableCents,
    lifetimePaidCents,
    w9Status: input.w9Status,
    payoutMethod: input.payoutMethod,
    minPayoutCents: MIN_PAYOUT_CENTS,
    months,
    payouts: input.payouts,
    campaigns: input.campaigns ?? [],
    team: input.team,
  }
}

export async function loadAffiliateDashboard(
  affiliateId: string,
  origin: string,
): Promise<AffiliateDashboard | null> {
  const [affiliate] = await db.select().from(affiliates).where(eq(affiliates.id, affiliateId)).limit(1)
  if (!affiliate) return null
  const pepper = affiliatePepper()

  const [clickRow] = await db
    .select({ n: count() })
    .from(affiliateClicks)
    .where(eq(affiliateClicks.affiliateId, affiliate.id))

  const referralRows = await db
    .select()
    .from(affiliateReferrals)
    .where(eq(affiliateReferrals.affiliateId, affiliate.id))

  const paidUserIds = new Set<string>()
  if (referralRows.length > 0) {
    const paid = await db
      .selectDistinct({ userId: billingRevenueLedger.userId })
      .from(billingRevenueLedger)
      .where(
        and(
          inArray(
            billingRevenueLedger.userId,
            referralRows.map((r) => r.referredUserId),
          ),
          eq(billingRevenueLedger.eventType, "charge"),
        ),
      )
    for (const p of paid) if (p.userId) paidUserIds.add(p.userId)
  }

  const statements = await db
    .select()
    .from(affiliateMonthlyStatements)
    .where(eq(affiliateMonthlyStatements.affiliateId, affiliate.id))
    .orderBy(sql`${affiliateMonthlyStatements.yearMonth} desc`)

  const statementPayload = []
  for (const st of statements) {
    const lines = await db
      .select()
      .from(affiliateStatementLines)
      .where(eq(affiliateStatementLines.statementId, st.id))
    statementPayload.push({
      yearMonth: st.yearMonth,
      status: st.status as StatementStatus,
      grossExTaxCents: st.grossExTaxCents,
      stripeFeeCents: st.stripeFeeCents,
      refundCents: st.refundCents,
      disputeCents: st.disputeCents,
      disputeFeeCents: st.disputeFeeCents,
      aiCostCents: st.aiCostCents,
      netProfitCents: st.netProfitCents,
      commissionCents: st.commissionCents,
      lines: lines.map((l) => ({
        referredUserId: l.referredUserId,
        grossExTaxCents: l.grossExTaxCents,
        stripeFeeCents: l.stripeFeeCents,
        refundCents: l.refundCents,
        disputeCents: l.disputeCents,
        disputeFeeCents: l.disputeFeeCents,
        aiCostAppliedCents: l.aiCostAppliedCents,
        netProfitCents: l.netProfitCents,
        commissionCents: l.commissionCents,
        carryForwardOutCents: l.carryForwardOutCents,
        freeTierCapApplied: l.freeTierCapApplied,
        payoutId: l.payoutId,
        statementStatus: st.status as StatementStatus,
      })),
    })
  }

  const payoutRows = await db
    .select()
    .from(affiliatePayouts)
    .where(eq(affiliatePayouts.affiliateId, affiliate.id))
    .orderBy(sql`${affiliatePayouts.requestedAt} desc`)

  const [reservedRow] = await db
    .select({
      total: sql<number>`coalesce(sum(${affiliatePayouts.amountCents}), 0)::int`,
    })
    .from(affiliatePayouts)
    .where(
      and(
        eq(affiliatePayouts.affiliateId, affiliate.id),
        inArray(affiliatePayouts.status, ["pending_approval", "approved", "paid"]),
      ),
    )

  const clickCampaigns = await db
    .select({
      campaign: affiliateClicks.campaign,
      n: count(),
    })
    .from(affiliateClicks)
    .where(eq(affiliateClicks.affiliateId, affiliate.id))
    .groupBy(affiliateClicks.campaign)

  const signupByCampaign = new Map<string, number>()
  for (const r of referralRows) {
    if (r.status === "revoked") continue
    const key = r.campaign ?? "direct"
    signupByCampaign.set(key, (signupByCampaign.get(key) ?? 0) + 1)
  }

  const commissionByCampaign = new Map<string, number>()
  for (const st of statementPayload) {
    for (const line of st.lines) {
      const ref = referralRows.find((r) => r.referredUserId === line.referredUserId)
      const key = ref?.campaign ?? "direct"
      commissionByCampaign.set(key, (commissionByCampaign.get(key) ?? 0) + line.commissionCents)
    }
  }

  const campaigns = clickCampaigns.map((c) => ({
    campaign: c.campaign ?? "direct",
    clicks: c.n,
    signups: signupByCampaign.get(c.campaign ?? "direct") ?? 0,
    commissionCents: commissionByCampaign.get(c.campaign ?? "direct") ?? 0,
  }))

  let team: DirectorTeamRow[] | undefined
  if (affiliate.tier === "director") {
    const children = await db.select().from(affiliates).where(eq(affiliates.parentAffiliateId, affiliate.id))
    team = []
    for (const child of children) {
      const childDash = await loadAffiliateDashboard(child.id, origin)
      if (!childDash) continue
      team.push({
        code: childDash.code,
        status: childDash.status,
        clicks: childDash.clicks,
        signups: childDash.signups,
        paidConversions: childDash.paidConversions,
        commissionCents: childDash.months.reduce((a, m) => a + m.commissionCents, 0),
      })
    }
  }

  return toAffiliateDashboard({
    code: affiliate.code,
    tier: affiliate.tier as "standard" | "director",
    status: affiliate.status as AffiliateDashboard["status"],
    origin,
    w9Status: affiliate.w9Status as AffiliateDashboard["w9Status"],
    payoutMethod: affiliate.payoutMethod,
    clicks: clickRow?.n ?? 0,
    referrals: referralRows.map((r) => ({
      id: r.id,
      referredUserId: r.referredUserId,
      status: r.status,
      campaign: r.campaign,
      revoked: r.status === "revoked",
      paid: paidUserIds.has(r.referredUserId),
    })),
    statements: statementPayload,
    payouts: payoutRows.map((p) => ({
      id: p.id,
      amountCents: p.amountCents,
      status: p.status,
      requestedAt: p.requestedAt,
      referenceNote: p.referenceNote,
    })),
    reservedOrPaidCents: reservedRow?.total ?? 0,
    commissionRateBps: affiliate.commissionRateBps,
    pepper,
    campaigns,
    team,
  })
}

export async function getAffiliateByUserId(userId: string) {
  const [row] = await db.select().from(affiliates).where(eq(affiliates.userId, userId)).limit(1)
  return row ?? null
}

export { getWithdrawableBalanceCents }