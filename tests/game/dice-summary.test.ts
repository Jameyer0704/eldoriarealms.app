import { describe, expect, it } from "vitest"
import { formatPlainDiceSummary } from "@/lib/game/dice-summary"

describe("formatPlainDiceSummary", () => {
  it("formats a charming success in plain language", () => {
    const line = formatPlainDiceSummary({
      dice: "d20",
      results: [14],
      modifier: 2,
      total: 16,
      purpose: "Charm Check",
      success: true,
      dc: 15,
    })
    expect(line).toBe("You rolled 14 + 2 charm = success!")
  })
})