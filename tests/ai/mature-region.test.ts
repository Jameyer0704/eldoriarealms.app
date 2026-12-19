import { describe, expect, it } from "vitest"
import { EXPLICIT_BLOCKED_STATES } from "@/lib/ai/explicit-state-blocklist"
import { isRegionEligibleForExplicit } from "@/lib/ai/mature-region"

const us = (region: string) => ({
  headers: {
    "x-vercel-ip-country": "US",
    "x-vercel-ip-country-region": region,
  },
})

describe("isRegionEligibleForExplicit", () => {
  it("placeholder blocklist is empty", () => {
    expect(EXPLICIT_BLOCKED_STATES).toEqual([])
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

  it("rejects US states on the blocklist", () => {
    expect(isRegionEligibleForExplicit(us("GA"), ["GA"])).toBe(false)
    expect(isRegionEligibleForExplicit(us("TX"), ["GA"])).toBe(true)
  })
})