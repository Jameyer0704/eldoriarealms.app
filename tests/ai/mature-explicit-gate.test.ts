import { describe, expect, it } from "vitest"
import {
  LEGAL_GATE_EXPLICIT_ENABLED,
  explicitTextAllowed,
} from "@/lib/ai/mature-explicit-gate"

const usTx = {
  headers: {
    "x-vercel-ip-country": "US",
    "x-vercel-ip-country-region": "TX",
  },
}

describe("explicit text legal gate", () => {
  it("LEGAL_GATE_EXPLICIT_ENABLED defaults to false in production code", () => {
    expect(LEGAL_GATE_EXPLICIT_ENABLED).toBe(false)
  })

  it("explicitTextAllowed is false while the compile-time gate is false", () => {
    expect(explicitTextAllowed()).toBe(false)
    expect(
      explicitTextAllowed(usTx, { LEGAL_GATE_EXPLICIT_ENABLED: "true" }),
    ).toBe(false)
  })
})