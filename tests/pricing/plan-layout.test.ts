import { describe, expect, it } from "vitest"
import {
  PRICING_MORE_TIER_IDS,
  PRICING_PRIMARY_TIER_IDS,
  annualSavingsUsd,
} from "@/lib/pricing/plan-layout"
import { getPlan } from "@/lib/billing/plans"

describe("pricing plan layout", () => {
  it("shows Adventurer with Hero and Legend as primary tiers", () => {
    expect(PRICING_PRIMARY_TIER_IDS).toEqual(["basic", "medium", "advanced"])
    expect(PRICING_MORE_TIER_IDS).toEqual(["max"])
    const basic = getPlan("basic")
    expect(basic?.name).toMatch(/Adventurer/i)
    expect(basic?.priceUsd).toBeGreaterThan(0)
  })

  it("computes annual savings", () => {
    const hero = getPlan("medium")
    expect(hero).toBeTruthy()
    if (!hero) return
    const save = annualSavingsUsd(hero.priceUsd, hero.annualPriceUsd)
    expect(save).toBeCloseTo(hero.priceUsd * 12 - hero.annualPriceUsd, 2)
  })
})