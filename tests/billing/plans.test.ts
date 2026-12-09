import { describe, it, expect } from "vitest"
import {
  PLANS,
  TURN_PACK,
  FREE_TIER_AI_TURNS,
  getPlan,
  aiTurnLimit,
  monthStartUtc,
  resolveTier,
  tierHasFeature,
  FEATURED_PLAN_ID,
} from "@/lib/billing/plans"
import { priceMeetsMargin } from "@/lib/billing/cost"
import { stripePriceId, turnPackPriceId } from "@/lib/billing/stripe-prices"

describe("billing plans", () => {
  it("defines four romantasy tiers with Hero featured", () => {
    expect(FEATURED_PLAN_ID).toBe("medium")
    expect(PLANS.map((p) => p.id)).toEqual(["basic", "medium", "advanced", "max"])
    expect(PLANS.find((p) => p.featured)?.name).toBe("Hero")
  })

  it("quotas increase with price and every plan is capped", () => {
    const limits = PLANS.map((p) => p.aiTurnsPerMonth)
    expect(limits.every((n) => Number.isFinite(n) && n > 0)).toBe(true)
    expect([...limits].sort((a, b) => a - b)).toEqual(limits)
    expect(limits[0]).toBeGreaterThan(FREE_TIER_AI_TURNS)
  })

  it("clears 3× worst-case margin at default catalog prices", () => {
    for (const plan of PLANS) {
      expect(
        priceMeetsMargin(plan.priceUsd, {
          aiTurnsPerMonth: plan.aiTurnsPerMonth,
          sceneImagesPerMonth: plan.limits.sceneImagesPerMonth,
          portraitsPerMonth: plan.limits.portraitsPerMonth,
        }),
      ).toBe(true)
    }
    expect(
      priceMeetsMargin(TURN_PACK.priceUsd, {
        aiTurnsPerMonth: TURN_PACK.turns,
        sceneImagesPerMonth: 0,
        portraitsPerMonth: 0,
      }),
    ).toBe(true)
  })

  it("does not advertise mature mode as something you pay for", () => {
    const text = [
      ...PLANS.flatMap((p) => [p.name, p.blurb, ...p.perks]),
      TURN_PACK.name,
      TURN_PACK.blurb,
    ].join("\n")
    expect(text).not.toMatch(/mature|nsfw|explicit|erotic|adult content/i)
  })

  it("resolves annual plan names to tiers", () => {
    expect(resolveTier([{ plan: "medium_annual", status: "active" }])).toBe("medium")
    expect(getPlan("medium_annual")?.aiTurnsPerMonth).toBe(450)
  })

  it("does not fall back to a baked-in Stripe price id", () => {
    const previous = process.env.STRIPE_PRICE_BASIC
    const previousAnnual = process.env.STRIPE_PRICE_BASIC_ANNUAL
    delete process.env.STRIPE_PRICE_BASIC
    delete process.env.STRIPE_PRICE_BASIC_ANNUAL
    expect(stripePriceId("basic", "month")).toBe("")
    expect(stripePriceId("basic", "year")).toBe("")
    process.env.STRIPE_PRICE_BASIC = "price_test_basic"
    expect(stripePriceId("basic", "month")).toBe("price_test_basic")
    if (previous === undefined) delete process.env.STRIPE_PRICE_BASIC
    else process.env.STRIPE_PRICE_BASIC = previous
    if (previousAnnual === undefined) delete process.env.STRIPE_PRICE_BASIC_ANNUAL
    else process.env.STRIPE_PRICE_BASIC_ANNUAL = previousAnnual
    expect(turnPackPriceId()).toBe("")
  })
})

describe("monthStartUtc", () => {
  it("returns the first instant of the month in UTC", () => {
    const d = monthStartUtc(new Date(Date.UTC(2026, 5, 9, 23, 59, 59)))
    expect(d.toISOString()).toBe("2026-06-01T00:00:00.000Z")
  })
})

describe("resolveTier", () => {
  it("picks the highest-priced active plan", () => {
    expect(
      resolveTier([
        { plan: "basic", status: "active" },
        { plan: "advanced_annual", status: "trialing" },
      ]),
    ).toBe("advanced")
  })
})

describe("tierHasFeature", () => {
  it("features unlock at advertised tiers", () => {
    expect(tierHasFeature("medium", "exclusive_archetypes")).toBe(true)
    expect(tierHasFeature("basic", "exclusive_archetypes")).toBe(false)
    expect(tierHasFeature("advanced", "premium_narrator")).toBe(true)
    expect(tierHasFeature("max", "priority_dm")).toBe(true)
  })
})

describe("aiTurnLimit", () => {
  it("maps tiers to limits", () => {
    expect(aiTurnLimit("free")).toBe(FREE_TIER_AI_TURNS)
    expect(aiTurnLimit("basic")).toBe(200)
  })
})