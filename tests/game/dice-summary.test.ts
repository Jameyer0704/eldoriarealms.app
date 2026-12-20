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

describe("d20 banner model", () => {
  it("shows a failed stealth check as Natural 4 + 2 = 6 vs DC 12", async () => {
    const { d20BannerModel } = await import("@/lib/game/dice-summary")
    const model = d20BannerModel({
      dice: "d20",
      results: [4],
      modifier: 2,
      total: 6,
      purpose: "Stealth",
      success: false,
      dc: 12,
    })
    expect(model).toMatchObject({
      natural: 4,
      modifier: 2,
      total: 6,
      dc: 12,
      skill: "Stealth",
      outcome: "fail",
    })
  })
})

describe("d20 banner pin restore", () => {
  it("restores the saved roll after load and does not hide it just because a roll is sending", async () => {
    const fs = await import("node:fs")
    const board = fs.readFileSync("components/game-board.tsx", "utf8")
    expect(board).toMatch(/pinEligibleD20Roll\(events\)/)
    expect(board).toMatch(/if \(optimisticAction\)/)
    expect(board).not.toMatch(/if \(isSending \|\| optimisticAction\)/)
    expect(board).not.toMatch(/if \(seenSfxIds\.current === null\) return\n    if \(optimisticAction\)/)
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