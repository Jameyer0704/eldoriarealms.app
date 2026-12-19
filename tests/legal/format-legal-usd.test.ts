import { describe, expect, it } from "vitest"
import { formatWholeDollarAmountsInLegalText } from "@/lib/legal/format-legal-usd"

describe("formatWholeDollarAmountsInLegalText", () => {
  it("formats Torchlight pack copy with two decimals", () => {
    expect(formatWholeDollarAmountsInLegalText("Torchlight pack: $6 for 35 turns")).toBe(
      "Torchlight pack: $6.00 for 35 turns",
    )
  })

  it("leaves amounts that already include cents alone", () => {
    expect(formatWholeDollarAmountsInLegalText("$6.00 once")).toBe("$6.00 once")
  })

  it("does not split comma-grouped thousands", () => {
    expect(formatWholeDollarAmountsInLegalText("Sovereign | $120 | $1,200")).toBe(
      "Sovereign | $120.00 | $1,200",
    )
  })
})