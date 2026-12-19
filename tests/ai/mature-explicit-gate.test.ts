import { describe, expect, it } from "vitest"
import {
  LEGAL_GATE_EXPLICIT_ENABLED,
  explicitTextAllowed,
} from "@/lib/ai/mature-explicit-gate"
import { EXPLICIT_TEXT_BLOCKED_STATES } from "@/lib/ai/explicit-state-blocklist"

const usTx = {
  headers: {
    "x-vercel-ip-country": "US",
    "x-vercel-ip-country-region": "TX",
  },
}

const gateEnvOn = { LEGAL_GATE_EXPLICIT_ENABLED: "true" }

describe("explicit text legal gate", () => {
  it("LEGAL_GATE_EXPLICIT_ENABLED is enabled in production code", () => {
    expect(LEGAL_GATE_EXPLICIT_ENABLED).toBe(true)
    expect(EXPLICIT_TEXT_BLOCKED_STATES).toEqual(["SD", "OH", "IA"])
  })

  it("requires env LEGAL_GATE_EXPLICIT_ENABLED=true when compile gate is on", () => {
    expect(explicitTextAllowed(usTx)).toBe(false)
    expect(explicitTextAllowed(usTx, gateEnvOn)).toBe(true)
  })

  it("blocks explicit text for SD, OH, and IA even when gates are on", () => {
    for (const state of EXPLICIT_TEXT_BLOCKED_STATES) {
      expect(
        explicitTextAllowed(
          {
            headers: {
              "x-vercel-ip-country": "US",
              "x-vercel-ip-country-region": state,
            },
          },
          gateEnvOn,
        ),
      ).toBe(false)
    }
  })

  it("treats missing or unknown US region as ineligible for explicit text", () => {
    expect(explicitTextAllowed({ headers: {} }, gateEnvOn)).toBe(false)
    expect(
      explicitTextAllowed(
        { headers: { "x-vercel-ip-country": "US", "x-vercel-ip-country-region": "" } },
        gateEnvOn,
      ),
    ).toBe(false)
    expect(
      explicitTextAllowed(
        { headers: { "x-vercel-ip-country": "CA", "x-vercel-ip-country-region": "ON" } },
        gateEnvOn,
      ),
    ).toBe(false)
  })
})