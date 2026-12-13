import { computeUserMonthlyNetProfitCents } from "@/lib/billing/net-profit"
import { utcMonthRange } from "@/lib/billing/ai-cost-query"
import {
  FREE_TIER_AI_DEFICIT_CAP_CENTS,
  HOLDBACK_DAYS,
  VELOCITY_SIGNUPS_PER_HOUR,
} from "@/lib/affiliates/constants"
import { normalizeEmail } from "@/lib/affiliates/email"

export type ReferralStatus = "active" | "flagged_fraud" | "revoked"
export type StatementStatus = "pending" | "payable" | "paid" | "clawed_back"
export type LineInclusion = "full" | "clawback_only" | "excluded"

export interface FraudInput {
  affiliateUserId: string
  referredUserId: string
  affiliateEmail: string
  referredEmail: string
  signupIpHash: string
  signupDeviceHash: string
  affiliateIpHashes: string[]
  affiliateDeviceHashes: string[]
  recentSignupsOnCode: number
}

export type FraudDecision =
  | { ok: true }
  | { ok: false; status: "revoked"; reason: "self_user_id" | "self_email" | "self_ip" | "self_device" }
  | { ok: false; status: "flagged_fraud"; reason: "velocity" }

export interface ReferredUserMonthInput {
  referredUserId: string
  status: ReferralStatus
  attributedAt: Date
  attributionExpiresAt: Date | null
  hasEverPaid: boolean
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
  aiCostCents: number
  carryForwardInCents: number
  clawbackProfitCents: number
}

export interface StatementLineDraft {
  referredUserId: string
  inclusion: LineInclusion
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
  aiCostCents: number
  aiCostAppliedCents: number
  freeTierCapApplied: boolean
  netProfitCents: number
  carryForwardInCents: number
  carryForwardOutCents: number
  clawbackProfitCents: number
  commissionCents: number
}

export interface MonthStatementDraft {
  yearMonth: string
  commissionRateBps: number
  activeReferredUsers: number
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
  aiCostCents: number
  netProfitCents: number
  carryForwardInCents: number
  carryForwardOutCents: number
  commissionCents: number
  eligibleForPayoutAt: Date
  lines: StatementLineDraft[]
}

export interface BalanceLine {
  referredUserId: string
  yearMonth: string
  statementStatus: StatementStatus
  commissionCents: number
  carryForwardOutCents: number
  payoutId: string | null
}

export function evaluateReferralFraud(input: FraudInput): FraudDecision {
  if (input.referredUserId === input.affiliateUserId) {
    return { ok: false, status: "revoked", reason: "self_user_id" }
  }
  if (normalizeEmail(input.affiliateEmail) === normalizeEmail(input.referredEmail)) {
    return { ok: false, status: "revoked", reason: "self_email" }
  }
  if (input.affiliateIpHashes.includes(input.signupIpHash)) {
    return { ok: false, status: "revoked", reason: "self_ip" }
  }
  if (input.affiliateDeviceHashes.includes(input.signupDeviceHash)) {
    return { ok: false, status: "revoked", reason: "self_device" }
  }
  if (input.recentSignupsOnCode >= VELOCITY_SIGNUPS_PER_HOUR) {
    return { ok: false, status: "flagged_fraud", reason: "velocity" }
  }
  return { ok: true }
}

export function holdbackEligibleAt(yearMonth: string): Date {
  const { end } = utcMonthRange(yearMonth)
  const lastDay = new Date(end.getTime() - 1)
  const d = new Date(
    Date.UTC(
      lastDay.getUTCFullYear(),
      lastDay.getUTCMonth(),
      lastDay.getUTCDate(),
      0,
      0,
      0,
      0,
    ),
  )
  d.setUTCDate(d.getUTCDate() + HOLDBACK_DAYS)
  return d
}

export function attributionExpiresAt(attributedAt: Date, termMonths: number | null): Date | null {
  if (termMonths === null) return null
  const d = new Date(attributedAt)
  d.setUTCMonth(d.getUTCMonth() + termMonths)
  return d
}

export function promoteStatementStatus(
  status: StatementStatus,
  eligibleForPayoutAt: Date,
  now: Date,
): StatementStatus {
  if (status === "paid" || status === "clawed_back") return status
  if (status === "payable") return "payable"
  if (status === "pending" && now >= eligibleForPayoutAt) return "payable"
  return "pending"
}

export function clawbackProfitCents(storedNet: number, freshNet: number): number {
  return Math.min(0, freshNet - storedNet)
}

function buildLine(
  user: ReferredUserMonthInput,
  input: { yearMonth: string; commissionRateBps: number },
): StatementLineDraft | null {
  const { start, end } = utcMonthRange(input.yearMonth)
  if (user.attributedAt >= end) return null

  const inTerm = user.attributionExpiresAt === null || start < user.attributionExpiresAt

  if (user.status === "flagged_fraud" || user.status === "revoked") {
    const carryIn = user.carryForwardInCents + user.clawbackProfitCents
    return {
      referredUserId: user.referredUserId,
      inclusion: "excluded",
      grossExTaxCents: 0,
      stripeFeeCents: 0,
      refundCents: 0,
      disputeCents: 0,
      disputeFeeCents: 0,
      aiCostCents: 0,
      aiCostAppliedCents: 0,
      freeTierCapApplied: false,
      netProfitCents: 0,
      carryForwardInCents: carryIn,
      carryForwardOutCents: user.status === "flagged_fraud" ? carryIn : 0,
      clawbackProfitCents: user.clawbackProfitCents,
      commissionCents: 0,
    }
  }

  const hasClawbackActivity =
    user.refundCents !== 0 || user.disputeCents !== 0 || user.disputeFeeCents !== 0

  if (!inTerm && !hasClawbackActivity) return null

  let inclusion: LineInclusion = "full"
  let gross = user.grossExTaxCents
  let stripeFee = user.stripeFeeCents
  let aiRaw = user.aiCostCents
  const refund = user.refundCents
  const dispute = user.disputeCents
  const disputeFee = user.disputeFeeCents

  if (!inTerm && hasClawbackActivity) {
    inclusion = "clawback_only"
    gross = 0
    stripeFee = 0
    aiRaw = 0
  }

  const freeTier = !user.hasEverPaid
  let aiApplied = aiRaw
  let freeTierCapApplied = false
  if (freeTier) {
    aiApplied = Math.min(aiRaw, FREE_TIER_AI_DEFICIT_CAP_CENTS)
    freeTierCapApplied = aiRaw > FREE_TIER_AI_DEFICIT_CAP_CENTS
  }

  const carryIn = user.carryForwardInCents + user.clawbackProfitCents
  const net = computeUserMonthlyNetProfitCents({
    grossExTaxCents: gross,
    stripeFeeCents: stripeFee,
    refundCents: refund,
    disputeCents: dispute,
    disputeFeeCents: disputeFee,
    aiCostCents: aiApplied,
  })
  const base = net + carryIn
  const commission = Math.floor((Math.max(0, base) * input.commissionRateBps) / 10000)
  const carryOut = Math.min(0, base)

  return {
    referredUserId: user.referredUserId,
    inclusion,
    grossExTaxCents: gross,
    stripeFeeCents: stripeFee,
    refundCents: refund,
    disputeCents: dispute,
    disputeFeeCents: disputeFee,
    aiCostCents: aiRaw,
    aiCostAppliedCents: aiApplied,
    freeTierCapApplied,
    netProfitCents: net,
    carryForwardInCents: carryIn,
    carryForwardOutCents: carryOut,
    clawbackProfitCents: user.clawbackProfitCents,
    commissionCents: commission,
  }
}

export function computeAffiliateMonthStatement(input: {
  yearMonth: string
  commissionRateBps: number
  users: ReferredUserMonthInput[]
}): MonthStatementDraft {
  const lines: StatementLineDraft[] = []
  for (const user of input.users) {
    const line = buildLine(user, {
      yearMonth: input.yearMonth,
      commissionRateBps: input.commissionRateBps,
    })
    if (line) lines.push(line)
  }

  const sum = (pick: (l: StatementLineDraft) => number) =>
    lines.reduce((acc, l) => acc + pick(l), 0)

  const eligibleForPayoutAt = holdbackEligibleAt(input.yearMonth)

  return {
    yearMonth: input.yearMonth,
    commissionRateBps: input.commissionRateBps,
    activeReferredUsers: lines.filter((l) => l.inclusion !== "excluded").length,
    grossExTaxCents: sum((l) => l.grossExTaxCents),
    stripeFeeCents: sum((l) => l.stripeFeeCents),
    refundCents: sum((l) => l.refundCents),
    disputeCents: sum((l) => l.disputeCents),
    disputeFeeCents: sum((l) => l.disputeFeeCents),
    aiCostCents: sum((l) => l.aiCostAppliedCents),
    netProfitCents: sum((l) => l.netProfitCents),
    carryForwardInCents: sum((l) => l.carryForwardInCents),
    carryForwardOutCents: sum((l) => l.carryForwardOutCents),
    commissionCents: sum((l) => l.commissionCents),
    eligibleForPayoutAt,
    lines,
  }
}

/** Per referred user, payable share before affiliate-level payout reservations. */
export function perUserUnreservedWithdrawableCents(
  lines: BalanceLine[],
  commissionRateBps: number,
): Map<string, number> {
  const byUser = new Map<string, BalanceLine[]>()
  for (const line of lines) {
    const list = byUser.get(line.referredUserId) ?? []
    list.push(line)
    byUser.set(line.referredUserId, list)
  }

  const out = new Map<string, number>()
  for (const [userId, userLines] of byUser) {
    let economic = 0
    for (const l of userLines) economic += l.commissionCents

    const latestLine = userLines.reduce((best, l) => (l.yearMonth >= best.yearMonth ? l : best))
    const latestCarry = latestLine.carryForwardOutCents
    if (latestCarry < 0) {
      economic += Math.floor((latestCarry * commissionRateBps) / 10000)
    }

    let pending = 0
    for (const l of userLines) {
      if (l.statementStatus === "pending") pending += l.commissionCents
    }
    out.set(userId, Math.max(0, economic - pending))
  }
  return out
}

export function computeWithdrawableBalanceCents(input: {
  lines: BalanceLine[]
  commissionRateBps: number
  reservedOrPaidCents: number
}): number {
  let total = 0
  for (const amount of perUserUnreservedWithdrawableCents(input.lines, input.commissionRateBps).values()) {
    total += amount
  }
  return total - input.reservedOrPaidCents
}