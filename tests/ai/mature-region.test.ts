import { describe, expect, it } from "vitest"
import {
  EXPLICIT_BLOCKED_STATES,
  EXPLICIT_TEXT_BLOCKED_STATES,
} from "@/lib/ai/explicit-state-blocklist"
import {
  EXPLICIT_REGION_BLOCKED_USER_NOTICE,
  isRegionBlockedForExplicit,
  isRegionEligibleForExplicit,
  isRegionEligibleForExplicitGeo,
} from "@/lib/ai/mature-region"
import { isExplicitTextBlockedState } from "@/lib/ai/explicit-state-blocklist"

const us = (region: string, stripeBillingState?: string) => ({
  headers: {
    "x-vercel-ip-country": "US",
    "x-vercel-ip-country-region": region,
  },
  stripeBillingState,
})

describe("isRegionEligibleForExplicit", () => {
  it("uses law-bot blocklist SD, OH, IA", () => {
    expect(EXPLICIT_TEXT_BLOCKED_STATES).toEqual(["SD", "OH", "IA"])
    expect(EXPLICIT_BLOCKED_STATES).toEqual(EXPLICIT_TEXT_BLOCKED_STATES)
    expect(isRegionEligibleForExplicit(us("SD"))).toBe(false)
    expect(isRegionEligibleForExplicit(us("OH"))).toBe(false)
    expect(isRegionEligibleForExplicit(us("IA"))).toBe(false)
  })

  it("allows US players with geo headers when state is not blocked", () => {
    expect(isRegionEligibleForExplicit(us("TX"))).toBe(true)
  })

  it("rejects non-US countries (explicit is US-only)", () => {
    expect(
      isRegionEligibleForExplicit({
        headers: { "x-vercel-ip-country": "CA", "x-vercel-ip-country-region": "ON" },
      }),
    ).toBe(false)
  })

  it("rejects missing or unknown geo headers", () => {
    expect(isRegionEligibleForExplicit(undefined)).toBe(false)
    expect(isRegionEligibleForExplicit({ headers: {} })).toBe(false)
    expect(isRegionEligibleForExplicit(us(""))).toBe(false)
    expect(isRegionEligibleForExplicit(us("Texas"))).toBe(false)
  })

  it("rejects when Stripe billing state is blocked even if IP is clear", () => {
    expect(isRegionEligibleForExplicit(us("TX", "OH"))).toBe(false)
    expect(isRegionEligibleForExplicit(us("TX", "TX"))).toBe(true)
  })

  it("§11.1 geo helper blocks SD/OH/IA on IP or billing", () => {
    expect(isExplicitTextBlockedState("oh")).toBe(true)
    expect(
      isRegionBlockedForExplicit({ country: "US", region: "SD", billingState: null }),
    ).toBe(true)
    expect(
      isRegionEligibleForExplicitGeo({
        country: "CA",
        region: "ON",
        billingState: "IA",
      }),
    ).toBe(false)
    expect(
      isRegionEligibleForExplicitGeo({
        country: "US",
        region: "TX",
        billingState: null,
      }),
    ).toBe(true)
    expect(EXPLICIT_REGION_BLOCKED_USER_NOTICE).toMatch(/unavailable in your state/i)
  })
})