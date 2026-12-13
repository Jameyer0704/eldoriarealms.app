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

  it("appends a server breakdown only when advantage was rolled", () => {
    const line = formatPlainDiceSummary({
      dice: "d20",
      results: [18],
      modifier: 5,
      total: 23,
      purpose: "Attack Roll",
      advantage: true,
      dropped: [7],
    })
    expect(line).toBe("You rolled 18 + 5 attack! · d20 18 + 5 = 23 (advantage, dropped 7)")
  })
})