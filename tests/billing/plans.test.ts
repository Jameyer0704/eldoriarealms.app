import { describe, it, expect } from "vitest"
import {
  PLANS,
  FREE_TIER_AI_TURNS,
  getPlan,
  aiTurnLimit,
  monthStartUtc,
  resolveTier,
} from "@/lib/billing/plans"

describe("billing plans", () => {
  it("defines exactly the four required tiers at the agreed prices", () => {
    expect(PLANS.map((p) => [p.id, p.priceUsd])).toEqual([
      ["basic", 9],
      ["medium", 20],
      ["advanced", 30],
      ["max", 100],
    ])
  })

  it("quotas increase with price; max is unlimited", () => {
    const limits = PLANS.map((p) => p.aiTurnsPerMonth)
    expect(limits[3]).toBeNull()
    const finite = limits.slice(0, 3) as number[]
    expect([...finite].sort((a, b) => a - b)).toEqual(finite)
    expect(finite[0]).toBeGreaterThan(FREE_TIER_AI_TURNS)
  })

  it("getPlan finds tiers by id and rejects unknowns", () => {
    expect(getPlan("medium")?.priceUsd).toBe(20)
    expect(getPlan("platinum")).toBeUndefined()
  })

  it("aiTurnLimit maps tiers to limits", () => {
    expect(aiTurnLimit("free")).toBe(FREE_TIER_AI_TURNS)
    expect(aiTurnLimit("basic")).toBe(500)
    expect(aiTurnLimit("max")).toBe(Number.POSITIVE_INFINITY)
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
