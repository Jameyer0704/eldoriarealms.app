import { describe, expect, it } from "vitest"
import { narrationTurnNumbers } from "@/lib/game/narration-index"

describe("narration turn indexing", () => {
  it("counts narrator turns inclusively while keeping other events at the current turn", () => {
    expect(
      narrationTurnNumbers([
        { event_type: "system" },
        { event_type: "narration" },
        { event_type: "player_action" },
        { event_type: "narration" },
        { event_type: "dice_roll" },
      ]),
    ).toEqual([0, 1, 1, 2, 2])
  })

  it("handles empty history and long returns without losing the running count", () => {
    expect(narrationTurnNumbers([])).toEqual([])
    const events = Array.from({ length: 10_000 }, (_, index) => ({
      event_type: index % 4 === 0 ? "narration" : "player_action",
    }))
    const turns = narrationTurnNumbers(events)
    expect(turns).toHaveLength(events.length)
    expect(turns.at(-1)).toBe(2_500)
  })
})
