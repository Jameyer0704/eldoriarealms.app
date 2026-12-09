import { describe, it, expect } from "vitest"
import {
  ANNUAL_MONTHS_BILLED,
  COST_MARGIN_MULTIPLIER,
  annualListPriceUsd,
  priceMeetsMargin,
  worstCaseMonthlyAiUsd,
} from "@/lib/billing/cost"
import { PLANS, TURN_PACK } from "@/lib/billing/plans"

describe("cost floor", () => {
  it("charges annual at ten months of monthly", () => {
    expect(ANNUAL_MONTHS_BILLED).toBe(10)
    expect(annualListPriceUsd(45)).toBe(450)
  })

  it("keeps default catalog plans above 3× worst-case AI after Stripe fees", () => {
    expect(COST_MARGIN_MULTIPLIER).toBe(3)
    for (const plan of PLANS) {
      const worst = worstCaseMonthlyAiUsd({
        aiTurnsPerMonth: plan.aiTurnsPerMonth,
        sceneImagesPerMonth: plan.limits.sceneImagesPerMonth,
        portraitsPerMonth: plan.limits.portraitsPerMonth,
      })
      expect(priceMeetsMargin(plan.priceUsd, {
        aiTurnsPerMonth: plan.aiTurnsPerMonth,
        sceneImagesPerMonth: plan.limits.sceneImagesPerMonth,
        portraitsPerMonth: plan.limits.portraitsPerMonth,
      }), plan.name).toBe(true)
      expect(worst).toBeGreaterThan(0)
    }
    expect(
      priceMeetsMargin(TURN_PACK.priceUsd, {
        aiTurnsPerMonth: TURN_PACK.turns,
        sceneImagesPerMonth: 0,
        portraitsPerMonth: 0,
      }),
    ).toBe(true)
  })
})