import { describe, expect, it } from "vitest"
import {
  advanceClock,
  clockAfterPlayerTurns,
  defaultWorldClock,
  mapSceneTimeOfDay,
  readWorldClock,
  shouldAdvanceClockOnTurn,
  TURNS_PER_CLOCK_STEP,
} from "@/lib/game/world-clock"

describe("world clock", () => {
  it("maps evening to dusk and midnight to night", () => {
    expect(mapSceneTimeOfDay("evening")).toBe("dusk")
    expect(mapSceneTimeOfDay("midnight")).toBe("night")
  })

  it("defaults old memory without clock to day 1 and mapped scene time", () => {
    const clock = readWorldClock({ scene: { timeOfDay: "evening" } })
    expect(clock.day).toBe(1)
    expect(clock.time).toBe("dusk")
  })

  it("advances one step per wait helper", () => {
    const next = advanceClock({ day: 2, time: "afternoon" })
    expect(next).toEqual({ day: 2, time: "dusk" })
  })

  it("advances after three player turns", () => {
    expect(TURNS_PER_CLOCK_STEP).toBe(3)
    expect(shouldAdvanceClockOnTurn(3)).toBe(true)
    expect(shouldAdvanceClockOnTurn(2)).toBe(false)
    const start = defaultWorldClock("morning")
    const after = clockAfterPlayerTurns(start, 3, 0)
    expect(after.time).toBe("afternoon")
  })
})