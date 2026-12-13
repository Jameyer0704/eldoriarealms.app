import { describe, expect, it } from "vitest"
import { foldServerFunnel, funnelRate } from "@/lib/growth/funnel-math"

describe("server funnel", () => {
  it("counts a 30-day cohort and ignores guests and older accounts", () => {
    const start = new Date("2026-12-01T00:00:00.000Z")
    const stages = foldServerFunnel(
      [
        { anonymous: false, createdAt: new Date("2026-12-02T00:00:00.000Z"), turnCount: 0, paid: false },
        { anonymous: false, createdAt: new Date("2026-12-03T00:00:00.000Z"), turnCount: 1, paid: false },
        { anonymous: false, createdAt: new Date("2026-12-04T00:00:00.000Z"), turnCount: 5, paid: true },
        { anonymous: true, createdAt: new Date("2026-12-04T00:00:00.000Z"), turnCount: 9, paid: false },
        { anonymous: false, createdAt: new Date("2026-11-01T00:00:00.000Z"), turnCount: 8, paid: true },
      ],
      start,
    )
    expect(stages.map((s) => [s.id, s.count])).toEqual([
      ["signup", 3],
      ["first_turn", 2],
      ["fifth_turn", 1],
      ["paid", 1],
    ])
    expect(funnelRate(2, 3)).toBe("67%")
    expect(funnelRate(0, 0)).toBe("—")
  })
})