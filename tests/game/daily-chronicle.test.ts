import { describe, expect, it } from "vitest"
import { fictionLimitViolation } from "@/lib/ai/fiction-limits"
import { premiseDecision } from "@/lib/game/custom-world"
import {
  DAILY_CHRONICLES,
  chronicleForInstant,
  chronicleIndex,
  chronicleSeed,
  dailyChronicleProblems,
  utcDateBadge,
} from "@/lib/game/daily-chronicle"

describe("daily chronicle calendar", () => {
  it("is a 14-row UTC catalog with no fiction-limit or injection problems", () => {
    expect(dailyChronicleProblems()).toEqual([])
    expect(DAILY_CHRONICLES).toHaveLength(14)
    expect(new Set(DAILY_CHRONICLES.map((row) => row.id)).size).toBe(14)
  })

  it("maps 2026-01-01 UTC to index 0 and repeats every 14 days", () => {
    const first = new Date("2026-01-01T00:00:00.000Z")
    const next = new Date("2026-01-02T12:00:00.000Z")
    const cycle = new Date("2026-01-15T00:00:00.000Z")
    expect(chronicleIndex(first)).toBe(0)
    expect(chronicleIndex(next)).toBe(1)
    expect(chronicleIndex(cycle)).toBe(0)
    expect(chronicleForInstant(first).id).toBe(DAILY_CHRONICLES[0].id)
    expect(chronicleForInstant(first).badge).toBe("Thursday · 1 Jan")
    expect(chronicleForInstant(first).utcDate).toBe("2026-01-01")
  })

  it("uses the UTC date when the local offset is still on the previous calendar day", () => {
    const instant = new Date("2026-12-13T23:30:00-05:00")
    expect(instant.toISOString()).toBe("2026-12-14T04:30:00.000Z")
    expect(utcDateBadge(instant)).toBe("Monday · 14 Dec")
    expect(chronicleIndex(instant)).toBe(11)
    expect(chronicleForInstant(new Date("2026-12-13T15:00:00.000Z")).id).toBe(DAILY_CHRONICLES[10].id)
  })

  it("builds a CustomWorldSeed the existing opener can parse", () => {
    const view = chronicleForInstant(new Date("2026-01-01T00:00:00.000Z"))
    expect(view.settingLabel.length).toBeGreaterThan(0)
    expect(view.companionLabel.length).toBeGreaterThan(0)
    for (const row of DAILY_CHRONICLES) {
      const seed = chronicleSeed(row)
      expect(seed).toEqual({
        settingId: row.settingId,
        companionId: row.companionId,
        premise: row.premise,
      })
      expect(premiseDecision(row.premise)).toEqual({ premise: row.premise, blocked: false })
      expect(fictionLimitViolation(row.title)).toBeNull()
      expect(fictionLimitViolation(row.tagline)).toBeNull()
      expect(fictionLimitViolation(row.premise)).toBeNull()
      expect(row.title).not.toMatch(/mature|nsfw|21\+/i)
      expect(row.tagline).not.toMatch(/mature|nsfw|21\+/i)
      expect(row.premise).not.toMatch(/mature|nsfw|21\+/i)
    }
  })
})