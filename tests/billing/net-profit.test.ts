import { describe, expect, it } from "vitest"
import {
  computeUserMonthlyNetProfitCents,
  estimateStripeFeeCents,
} from "@/lib/billing/net-profit"

describe("estimateStripeFeeCents", () => {
  it("applies 2.9% + 30¢ with half-up floor", () => {
    expect(estimateStripeFeeCents(4500)).toBe(161)
    expect(estimateStripeFeeCents(0)).toBe(30)
  })
})

describe("computeUserMonthlyNetProfitCents", () => {
  it("subtracts fees, refunds, disputes, and AI cost", () => {
    expect(
      computeUserMonthlyNetProfitCents({
        grossExTaxCents: 4500,
        stripeFeeCents: 161,
        refundCents: 0,
        disputeCents: 0,
        disputeFeeCents: 0,
        aiCostCents: 420,
      }),
    ).toBe(3919)
  })

  it("treats negative dispute cents as recovered gross", () => {
    expect(
      computeUserMonthlyNetProfitCents({
        grossExTaxCents: 0,
        stripeFeeCents: 0,
        refundCents: 0,
        disputeCents: -4500,
        disputeFeeCents: 0,
        aiCostCents: 0,
      }),
    ).toBe(4500)
  })
})