import { readFileSync } from "node:fs"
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
    expect(line).toBe("You rolled 14 + 2 = 16 for Charm · Success")
  })

  it("maps informal purpose labels to skills", () => {
    const line = formatPlainDiceSummary({
      dice: "d20",
      results: [11],
      modifier: 6,
      total: 17,
      purpose: "hiding",
      success: true,
    })
    expect(line).toContain("for Stealth")
  })

  it("keeps multi-word skill names intact", () => {
    const line = formatPlainDiceSummary({
      dice: "d20",
      results: [15],
      modifier: 2,
      total: 17,
      purpose: "Sleight of Hand",
      success: true,
      dc: 13,
    })
    expect(line).toContain("Sleight of Hand")
    expect(line).not.toMatch(/\+ 2 hand/i)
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
    expect(line).toBe(
      "You rolled 18 + 5 = 23 for Attack · d20 18 + 5 = 23 (advantage, dropped 7)",
    )
  })
})

describe("shouldClearD20BannerForLogEvent", () => {
  it("clears on the next player action, not the roll result narration", async () => {
    const { shouldClearD20BannerForLogEvent } = await import("@/lib/game/dice-summary")
    expect(shouldClearD20BannerForLogEvent("narration")).toBe(false)
    expect(shouldClearD20BannerForLogEvent("player_action")).toBe(true)
    expect(shouldClearD20BannerForLogEvent("dice_roll")).toBe(false)
  })

  it("is wired into game-board stream and log handling", () => {
    const board = readFileSync("components/game-board.tsx", "utf8")
    const streamTurn = board.match(/const streamTurn = useCallback\([\s\S]*?^  \}, \[/m)?.[0] ?? ""
    expect(streamTurn).toMatch(/!body\.roll[\s\S]*setLiveRoll\(null\)/)
    expect(board).toMatch(/shouldClearD20BannerForLogEvent\(event\.event_type\)/)
  })
})