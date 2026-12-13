import { describe, expect, it } from "vitest"
import { computeCampaignDiceStats } from "@/lib/game/dice-stats"

function d20(natural: number, extra: Record<string, unknown> = {}) {
  return {
    event_type: "dice_roll",
    dice_data: { dice: "d20", results: [natural], total: natural, ...extra },
  }
}

describe("computeCampaignDiceStats", () => {
  it("returns an empty luck line for missing or junk input", () => {
    for (const input of [null, undefined, {}, "nope", []]) {
      expect(computeCampaignDiceStats(input)).toEqual({
        totalRolls: 0,
        averageD20: null,
        nat20s: 0,
        nat1s: 0,
        highest: null,
        recent: [],
      })
    }
  })

  it("counts d20 faces only and ignores other dice", () => {
    const stats = computeCampaignDiceStats([
      d20(20, { purpose: "Attack Roll", modifier: 5, total: 25 }),
      d20(1),
      { event_type: "dice_roll", dice_data: { dice: "2d6", results: [6, 6], total: 12 } },
      { event_type: "dice_roll", dice_data: { dice: 20 } },
      { event_type: "dice_roll", dice_data: null },
      { event_type: "narration", message: "no roll", dice_data: { dice: "d20", results: [15], total: 15 } },
      { eventType: "dice_roll", diceData: { dice: "1d20", results: [10], total: 10, purpose: "  stealth   check  " } },
    ])
    expect(stats.totalRolls).toBe(3)
    expect(stats.nat20s).toBe(1)
    expect(stats.nat1s).toBe(1)
    expect(stats.highest).toBe(20)
    expect(stats.averageD20).toBe(10.3)
    expect(stats.recent.map((row) => row.natural)).toEqual([10, 1, 20])
    expect(stats.recent[0]?.label).toBe("stealth check")
    expect(stats.recent[2]?.label).toBe("Attack Roll")
    expect(stats.recent[2]?.total).toBe(25)
  })

  it("keeps the 12 newest rolls, newest first", () => {
    const messages = Array.from({ length: 13 }, (_, i) => d20((i % 20) + 1))
    const stats = computeCampaignDiceStats(messages)
    expect(stats.totalRolls).toBe(13)
    expect(stats.recent).toHaveLength(12)
    expect(stats.recent[0]?.natural).toBe(13)
    expect(stats.recent[11]?.natural).toBe(2)
  })

  it("rejects a natural face outside 1 to 20", () => {
    const stats = computeCampaignDiceStats([
      { event_type: "dice_roll", dice_data: { dice: "d20", results: [0], total: 0 } },
      { event_type: "dice_roll", dice_data: { dice: "d20", results: [21], total: 21 } },
      { event_type: "dice_roll", dice_data: { dice: "d20", results: [Number.NaN], total: 4 } },
    ])
    expect(stats.totalRolls).toBe(0)
    expect(stats.averageD20).toBeNull()
  })
})