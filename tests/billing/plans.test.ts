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
} from "@/lib/billing/plans"
import { allowanceStaysAboveCost } from "@/lib/billing/cost"
import { stripePriceId, turnPackPriceId } from "@/lib/billing/stripe-prices"

describe("billing plans", () => {
  it("defines four capped tiers at the default prices", () => {
    expect(PLANS.map((p) => [p.id, p.priceUsd, p.aiTurnsPerMonth])).toEqual([
      ["basic", 15, 400],
      ["medium", 29, 900],
      ["advanced", 49, 1500],
      ["max", 99, 3000],
    ])
  })

  it("quotas increase with price and every plan is capped", () => {
    const limits = PLANS.map((p) => p.aiTurnsPerMonth)
    expect(limits.every((n) => Number.isFinite(n) && n > 0)).toBe(true)
    expect([...limits].sort((a, b) => a - b)).toEqual(limits)
    expect(limits[0]).toBeGreaterThan(FREE_TIER_AI_TURNS)
  })

  it("stays above estimated xAI cost even if the buyer uses the whole allowance", () => {
    for (const plan of PLANS) {
      expect(allowanceStaysAboveCost(plan.priceUsd, plan.aiTurnsPerMonth)).toBe(true)
    }
    expect(allowanceStaysAboveCost(TURN_PACK.priceUsd, TURN_PACK.turns)).toBe(true)
  })

  it("does not advertise mature mode as something you pay for", () => {
    const text = [
      ...PLANS.flatMap((p) => [p.name, p.blurb, ...p.perks]),
      TURN_PACK.name,
      TURN_PACK.blurb,
    ].join("\n")
    expect(text).not.toMatch(/mature|nsfw|explicit|erotic|adult content/i)
  })

  it("getPlan finds tiers by id and rejects unknowns", () => {
    expect(getPlan("medium")?.priceUsd).toBe(29)
    expect(getPlan("platinum")).toBeUndefined()
  })

  it("aiTurnLimit maps tiers to limits", () => {
    expect(aiTurnLimit("free")).toBe(FREE_TIER_AI_TURNS)
    expect(aiTurnLimit("basic")).toBe(400)
    expect(aiTurnLimit("max")).toBe(3000)
  })

  it("does not fall back to a baked-in Stripe price id", () => {
    const previous = process.env.STRIPE_PRICE_BASIC
    const previousPack = process.env.STRIPE_PRICE_TURN_PACK
    delete process.env.STRIPE_PRICE_BASIC
    delete process.env.STRIPE_PRICE_TURN_PACK
    expect(stripePriceId("basic")).toBe("")
    expect(turnPackPriceId()).toBe("")
    process.env.STRIPE_PRICE_BASIC = "price_test_basic"
    expect(stripePriceId("basic")).toBe("price_test_basic")
    if (previous === undefined) delete process.env.STRIPE_PRICE_BASIC
    else process.env.STRIPE_PRICE_BASIC = previous
    if (previousPack === undefined) delete process.env.STRIPE_PRICE_TURN_PACK
    else process.env.STRIPE_PRICE_TURN_PACK = previousPack
  })
})

describe("monthStartUtc", () => {
  it("returns the first instant of the month in UTC", () => {
    const d = monthStartUtc(new Date(Date.UTC(2026, 5, 9, 23, 59, 59)))
    expect(d.toISOString()).toBe("2026-06-01T00:00:00.000Z")
  })

  it("handles the first of the month", () => {
    const d = monthStartUtc(new Date(Date.UTC(2026, 0, 1, 0, 0, 0)))
    expect(d.toISOString()).toBe("2026-01-01T00:00:00.000Z")
  })
})

describe("resolveTier", () => {
  it("returns free when there are no rows", () => {
    expect(resolveTier([])).toBe("free")
  })

  it("ignores canceled and incomplete subscriptions", () => {
    expect(
      resolveTier([
        { plan: "max", status: "canceled" },
        { plan: "basic", status: "incomplete" },
      ]),
    ).toBe("free")
  })

  it("picks the highest-priced active plan", () => {
    expect(
      resolveTier([
        { plan: "basic", status: "active" },
        { plan: "advanced", status: "trialing" },
      ]),
    ).toBe("advanced")
  })

  it("ignores unknown plan names", () => {
    expect(resolveTier([{ plan: "mystery", status: "active" }])).toBe("free")
  })
})

describe("tierHasFeature", () => {
  it("free tier includes age-gated mature mode but not images or voice", () => {
    expect(tierHasFeature("free", "mature")).toBe(true)
    expect(tierHasFeature("free", "images")).toBe(false)
    expect(tierHasFeature("free", "tts")).toBe(false)
  })

  it("features unlock at their advertised tier", () => {
    expect(tierHasFeature("basic", "mature")).toBe(true)
    expect(tierHasFeature("basic", "images")).toBe(false)
    expect(tierHasFeature("medium", "images")).toBe(true)
    expect(tierHasFeature("medium", "tts")).toBe(false)
    expect(tierHasFeature("advanced", "tts")).toBe(true)
  })

  it("higher tiers inherit every lower perk", () => {
    for (const feature of ["mature", "images", "tts"] as const) {
      expect(tierHasFeature("max", feature)).toBe(true)
    }
  })
})
