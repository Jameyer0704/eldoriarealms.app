import { describe, expect, it } from "vitest"
import {
  allocateSigned,
  allocateUserMonth,
  foldRevenueRows,
  rollupCohorts,
} from "@/lib/billing/margin-cohorts"
import { computeUserMonthlyNetProfitCents } from "@/lib/billing/net-profit"
import { microcentsToCents } from "@/lib/billing/ai-cost-rates"

describe("margin cohorts", () => {
  it("allocateSigned examples", () => {
    expect(allocateSigned(5, [1, 1, 1])).toEqual([2, 2, 1])
    expect(allocateSigned(-5, [1, 1, 1])).toEqual([-2, -2, -1])
    expect(allocateSigned(100, [1, 1, 2])).toEqual([25, 25, 50])
  })

  it("foldRevenueRows dispute sign", () => {
    const folded = foldRevenueRows([
      { eventType: "charge", grossCents: 4500, taxCents: 0, stripeFeeCents: 161 },
      { eventType: "dispute_won", grossCents: 4500, taxCents: 0, stripeFeeCents: 0 },
    ])
    expect(folded.disputeCents).toBe(-4500)
    expect(folded.grossExTaxCents).toBe(4500)
    const net = computeUserMonthlyNetProfitCents({
      grossExTaxCents: folded.grossExTaxCents,
      stripeFeeCents: folded.stripeFeeCents,
      refundCents: folded.refundCents,
      disputeCents: folded.disputeCents,
      disputeFeeCents: folded.disputeFeeCents,
      aiCostCents: 0,
    })
    expect(Number.isFinite(net)).toBe(true)
  })

  it("splits revenue and AI by mode weights", () => {
    const cohorts = allocateUserMonth({
      userId: "u1",
      tier: "basic",
      source: "organic",
      grossExTaxCents: 4500,
      stripeFeeCents: 161,
      refundCents: 0,
      disputeCents: 0,
      disputeFeeCents: 0,
      aiMicrocentsByMode: { standard: 3_000_000, mature: 1_000_000 },
    })
    expect(cohorts).toHaveLength(2)
    const grossSum = cohorts.reduce((s, c) => s + c.grossExTaxCents, 0)
    const aiSum = cohorts.reduce((s, c) => s + c.aiCostCents, 0)
    expect(grossSum).toBe(4500)
    expect(aiSum).toBe(microcentsToCents(4_000_000))
    const standard = cohorts.find((c) => c.contentMode === "standard")
    expect(standard?.grossExTaxCents).toBe(3375)
  })

  it("unattributed AI-only month is negative", () => {
    const cohorts = allocateUserMonth({
      userId: "u2",
      tier: "free",
      source: "organic",
      grossExTaxCents: 0,
      stripeFeeCents: 0,
      refundCents: 0,
      disputeCents: 0,
      disputeFeeCents: 0,
      aiMicrocentsByMode: { unattributed: 2_000_000 },
    })
    expect(cohorts).toHaveLength(1)
    expect(cohorts[0]?.contentMode).toBe("unattributed")
    expect(cohorts[0]?.negative).toBe(true)
    expect(cohorts[0]?.aiCostCents).toBe(2)
    expect(cohorts[0]?.grossMarginBps).toBeNull()
  })

  it("rollupCohorts sums identical keys", () => {
    const row = {
      tier: "basic" as const,
      contentMode: "standard" as const,
      source: "organic" as const,
      grossExTaxCents: 100,
      stripeFeeCents: 5,
      refundCents: 0,
      disputeCents: 0,
      disputeFeeCents: 0,
      aiCostCents: 10,
      netProfitCents: 85,
      grossMarginBps: 8500,
      negative: false,
    }
    const rolled = rollupCohorts([row, row])
    expect(rolled[0]?.grossExTaxCents).toBe(200)
    expect(rolled[0]?.aiCostCents).toBe(20)
  })
})