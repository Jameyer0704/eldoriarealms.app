import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { cheapestUnlockingPlan } from "@/lib/billing/feature-lock-price"

const V2_KEYS = [
  "STRIPE_PRICE_ADVENTURER_MONTHLY_V2",
  "STRIPE_PRICE_HERO_MONTHLY_V2",
  "STRIPE_PRICE_LEGEND_MONTHLY_V2",
  "STRIPE_PRICE_SOVEREIGN_MONTHLY_V2",
] as const

describe("cheapest unlocking plan price", () => {
  const saved = { ...process.env }

  beforeEach(() => {
    for (const key of V2_KEYS) delete process.env[key]
    process.env.STRIPE_PRICE_ADVENTURER_MONTHLY_V2 = "price_v2_adv_m"
    process.env.STRIPE_PRICE_HERO_MONTHLY_V2 = "price_v2_hero_m"
    process.env.STRIPE_PRICE_LEGEND_MONTHLY_V2 = "price_v2_leg_m"
    process.env.STRIPE_PRICE_SOVEREIGN_MONTHLY_V2 = "price_v2_sov_m"
  })

  afterEach(() => {
    process.env = { ...saved }
  })

  it("uses Hero for scene images and portraits", () => {
    expect(cheapestUnlockingPlan("images")).toMatchObject({
      id: "medium",
      name: "Hero",
      priceUsd: 19.99,
    })
  })

  it("uses Legend for voice and premium narrator", () => {
    expect(cheapestUnlockingPlan("tts")).toMatchObject({
      id: "advanced",
      name: "Legend",
      priceUsd: 34.99,
    })
    expect(cheapestUnlockingPlan("premium_narrator")).toMatchObject({
      id: "advanced",
      name: "Legend",
      priceUsd: 34.99,
    })
  })
})
