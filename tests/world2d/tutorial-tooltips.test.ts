import { describe, expect, it } from "vitest"
import { tooltipCopy } from "@/lib/game/content/rules-glossary"
import {
  defaultLearnProgress,
  dismissTooltip,
  markTooltipSeen,
  nextUnseenTooltip,
  shouldShowFirstTimeTooltip,
  tooltipTriggeredBy,
  tooltipsTriggeredByContext,
} from "@/lib/world2d/tutorial"

describe("learn tooltip trigger and dismiss", () => {
  it("triggers d20 on a dice signal and AC on a fight hook", () => {
    expect(tooltipTriggeredBy({ type: "dice" })).toBe("d20")
    expect(tooltipTriggeredBy({ type: "fight" })).toBe("ac")
    expect(tooltipTriggeredBy({ type: "move" })).toBeNull()
  })

  it("lists first-time rules in a stable order", () => {
    expect(
      tooltipsTriggeredByContext({
        sawD20: true,
        sawAbilityCheck: true,
        sawAc: true,
        sawHp: true,
        sawAdvantage: true,
        sawSavingThrow: true,
      }),
    ).toEqual(["d20", "ability_check", "ac", "hp", "advantage", "saving_throw"])
  })

  it("shows a tooltip once, then stays dismissed", () => {
    let progress = defaultLearnProgress()
    expect(shouldShowFirstTimeTooltip(progress, "d20")).toBe(true)
    expect(nextUnseenTooltip(progress, ["d20", "ac"])).toBe("d20")
    progress = markTooltipSeen(progress, "d20")
    progress = dismissTooltip(progress, "d20")
    expect(shouldShowFirstTimeTooltip(progress, "d20")).toBe(false)
    expect(nextUnseenTooltip(progress, ["d20", "ac"])).toBe("ac")
  })

  it("keeps each tooltip to one short plain line", () => {
    for (const id of ["d20", "ability_check", "ac", "hp", "advantage", "saving_throw"] as const) {
      const copy = tooltipCopy(id)
      expect(copy.short.length).toBeGreaterThan(12)
      expect(copy.short.length).toBeLessThan(90)
      expect(copy.short.split(".").filter(Boolean).length).toBeLessThanOrEqual(2)
    }
  })
})
