export interface MonthlyNetProfitInput {
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
  aiCostCents: number
}

function assertNonNegInt(name: string, value: number) {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error("net profit inputs must be non-negative integers")
  }
}

export function estimateStripeFeeCents(grossCents: number): number {
  if (!Number.isInteger(grossCents) || grossCents < 0) {
    throw new Error("net profit inputs must be non-negative integers")
  }
  return Math.floor((grossCents * 29 + 500) / 1000) + 30
}

export function computeUserMonthlyNetProfitCents(input: MonthlyNetProfitInput): number {
  assertNonNegInt("grossExTaxCents", input.grossExTaxCents)
  assertNonNegInt("stripeFeeCents", input.stripeFeeCents)
  assertNonNegInt("refundCents", input.refundCents)
  assertNonNegInt("disputeFeeCents", input.disputeFeeCents)
  assertNonNegInt("aiCostCents", input.aiCostCents)
  if (!Number.isInteger(input.disputeCents)) {
    throw new Error("net profit inputs must be non-negative integers")
  }
  return (
    input.grossExTaxCents -
    input.stripeFeeCents -
    input.refundCents -
    input.disputeCents -
    input.disputeFeeCents -
    input.aiCostCents
  )
}