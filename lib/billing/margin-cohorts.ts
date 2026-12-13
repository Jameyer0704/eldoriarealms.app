import { computeUserMonthlyNetProfitCents } from "@/lib/billing/net-profit"
import { microcentsToCents } from "@/lib/billing/ai-cost-rates"

export interface RevenueLedgerRow {
  eventType: string
  grossCents: number
  taxCents: number
  stripeFeeCents: number
}

export interface FoldedRevenue {
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
}

export function foldRevenueRows(rows: RevenueLedgerRow[]): FoldedRevenue {
  let grossExTaxCents = 0
  let stripeFeeCents = 0
  let refundCents = 0
  let disputeOpened = 0
  let disputeWon = 0
  let disputeFeeCents = 0

  for (const row of rows) {
    switch (row.eventType) {
      case "charge":
        grossExTaxCents += row.grossCents - row.taxCents
        stripeFeeCents += row.stripeFeeCents
        break
      case "refund":
        refundCents += row.grossCents
        break
      case "dispute_opened":
        disputeOpened += row.grossCents
        disputeFeeCents += row.stripeFeeCents
        break
      case "dispute_won":
        disputeWon += row.grossCents
        break
      case "dispute_lost":
        disputeFeeCents += row.stripeFeeCents
        break
      default:
        break
    }
  }

  return {
    grossExTaxCents,
    stripeFeeCents,
    refundCents,
    disputeCents: disputeOpened - disputeWon,
    disputeFeeCents,
  }
}

export type MarginTier = "free" | "pack" | "basic" | "medium" | "advanced" | "max"
export type MarginContentMode = "standard" | "mature" | "unattributed"
export type MarginSource = "affiliate" | "organic"

export interface MarginUserMonthInput {
  userId: string
  tier: MarginTier
  source: MarginSource
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
  aiMicrocentsByMode: Partial<Record<MarginContentMode, number>>
}

export interface MarginCohort {
  tier: MarginTier
  contentMode: MarginContentMode
  source: MarginSource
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

const MODES: MarginContentMode[] = ["standard", "mature", "unattributed"]

export function allocateSigned(total: number, weights: number[]): number[] {
  if (weights.length === 0) return []
  if (total < 0) return allocateSigned(-total, weights).map((n) => -n)

  const sum = weights.reduce((a, b) => a + b, 0)
  if (sum === 0) {
    const out = weights.map(() => 0)
    out[0] = total
    return out
  }

  const floors = weights.map((w) => Math.floor((total * w) / sum))
  const remainders = weights.map((w, i) => ({
    i,
    rem: (total * w) % sum,
  }))
  let leftover = total - floors.reduce((a, b) => a + b, 0)
  remainders.sort((a, b) => b.rem - a.rem || a.i - b.i)
  const out = [...floors]
  for (let k = 0; leftover > 0 && k < remainders.length; k++) {
    out[remainders[k]!.i]! += 1
    leftover--
  }
  return out
}

export function allocateUserMonth(input: MarginUserMonthInput): MarginCohort[] {
  const weights = MODES.map((m) => input.aiMicrocentsByMode[m] ?? 0)
  const weightSum = weights.reduce((a, b) => a + b, 0)
  const effectiveWeights = weightSum === 0 ? [0, 0, 1] : weights

  const microSum = MODES.reduce((s, m) => s + (input.aiMicrocentsByMode[m] ?? 0), 0)
  const totalAi = microcentsToCents(microSum)

  const grossParts = allocateSigned(input.grossExTaxCents, effectiveWeights)
  const feeParts = allocateSigned(input.stripeFeeCents, effectiveWeights)
  const refundParts = allocateSigned(input.refundCents, effectiveWeights)
  const disputeParts = allocateSigned(input.disputeCents, effectiveWeights)
  const disputeFeeParts = allocateSigned(input.disputeFeeCents, effectiveWeights)
  const aiParts = allocateSigned(totalAi, effectiveWeights)

  const cohorts: MarginCohort[] = []
  for (let i = 0; i < MODES.length; i++) {
    const grossExTaxCents = grossParts[i]!
    const stripeFeeCents = feeParts[i]!
    const refundCents = refundParts[i]!
    const disputeCents = disputeParts[i]!
    const disputeFeeCents = disputeFeeParts[i]!
    const aiCostCents = aiParts[i]!
    if (
      grossExTaxCents === 0 &&
      stripeFeeCents === 0 &&
      refundCents === 0 &&
      disputeCents === 0 &&
      disputeFeeCents === 0 &&
      aiCostCents === 0
    ) {
      continue
    }
    const netProfitCents = computeUserMonthlyNetProfitCents({
      grossExTaxCents,
      stripeFeeCents,
      refundCents,
      disputeCents,
      disputeFeeCents,
      aiCostCents,
    })
    cohorts.push({
      tier: input.tier,
      contentMode: MODES[i]!,
      source: input.source,
      grossExTaxCents,
      stripeFeeCents,
      refundCents,
      disputeCents,
      disputeFeeCents,
      aiCostCents,
      netProfitCents,
      grossMarginBps:
        grossExTaxCents !== 0 ? Math.round((netProfitCents * 10000) / grossExTaxCents) : null,
      negative: netProfitCents < 0,
    })
  }
  return cohorts
}

export function rollupCohorts(rows: MarginCohort[]): MarginCohort[] {
  const map = new Map<string, MarginCohort>()
  for (const row of rows) {
    const key = `${row.tier}|${row.contentMode}|${row.source}`
    const prev = map.get(key)
    if (!prev) {
      map.set(key, { ...row })
      continue
    }
    prev.grossExTaxCents += row.grossExTaxCents
    prev.stripeFeeCents += row.stripeFeeCents
    prev.refundCents += row.refundCents
    prev.disputeCents += row.disputeCents
    prev.disputeFeeCents += row.disputeFeeCents
    prev.aiCostCents += row.aiCostCents
    prev.netProfitCents += row.netProfitCents
  }
  return [...map.values()].map((c) => ({
    ...c,
    grossMarginBps:
      c.grossExTaxCents !== 0 ? Math.round((c.netProfitCents * 10000) / c.grossExTaxCents) : null,
    negative: c.netProfitCents < 0,
  }))
}