import { describe, expect, it } from "vitest"
import { legalGateExplicitEnabled } from "@/lib/mature/explicit-gate"

describe("LEGAL_GATE_EXPLICIT_ENABLED", () => {
  it("defaults false when unset or not true", () => {
    expect(legalGateExplicitEnabled({})).toBe(false)
    expect(legalGateExplicitEnabled({ LEGAL_GATE_EXPLICIT_ENABLED: "" })).toBe(false)
    expect(legalGateExplicitEnabled({ LEGAL_GATE_EXPLICIT_ENABLED: "false" })).toBe(false)
  })

  it("is true only when explicitly set to true", () => {
    expect(legalGateExplicitEnabled({ LEGAL_GATE_EXPLICIT_ENABLED: "true" })).toBe(true)
  })
})