import { describe, expect, it } from "vitest"
import { consecutiveUtcStreak, utcDayKey } from "@/lib/game/play-streak"

describe("play streak", () => {
  const now = new Date("2026-06-10T15:00:00.000Z")

  it("counts a run that includes today", () => {
    expect(consecutiveUtcStreak(["2026-06-08", "2026-06-09", "2026-06-10"], now)).toEqual({
      count: 3,
      continuesToday: true,
    })
  })

  it("keeps yesterday's run alive until the UTC day ends", () => {
    expect(consecutiveUtcStreak(["2026-06-08", "2026-06-09"], now)).toEqual({
      count: 2,
      continuesToday: false,
    })
  })

  it("breaks when yesterday is missing", () => {
    expect(consecutiveUtcStreak(["2026-06-08"], now)).toEqual({ count: 0, continuesToday: false })
    expect(consecutiveUtcStreak([], now)).toEqual({ count: 0, continuesToday: false })
  })

  it("formats utc day keys", () => {
    expect(utcDayKey(now)).toBe("2026-06-10")
  })
})