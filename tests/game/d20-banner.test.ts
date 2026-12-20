import { describe, expect, it } from "vitest"
import { d20BannerModel } from "@/lib/game/dice-summary"
import type { DiceRoll } from "@/lib/types"

function roll(partial: Partial<DiceRoll>): DiceRoll {
  return {
    dice: "d20",
    results: [14],
    modifier: 3,
    total: 17,
    dc: 15,
    success: true,
    ...partial,
  }
}

describe("d20 banner model", () => {
  it("shows natural, modifier, total, and DC", () => {
    const model = d20BannerModel(roll({}))
    expect(model).toMatchObject({
      natural: 14,
      modifier: 3,
      total: 17,
      dc: 15,
      mode: "straight",
      outcome: "success",
    })
    expect(model).toMatchObject({ skill: null })
    expect(model?.aria).toBe("Natural 14, plus 3, total 17, versus DC 15, success.")
  })

  it("names advantage from the kept die and ignores non-d20", () => {
    const model = d20BannerModel(roll({ advantage: true, dropped: [4], results: [18], total: 21, success: true }))
    expect(model?.mode).toBe("advantage")
    expect(model?.natural).toBe(18)
    expect(model?.aria).toContain("advantage")
    expect(d20BannerModel(roll({ dice: "2d6", results: [3, 4], total: 7 }))).toBeNull()
    expect(d20BannerModel(roll({ disadvantage: true, success: false, total: 8, dc: 15 }))?.outcome).toBe("fail")
    expect(d20BannerModel(roll({ dc: undefined, success: undefined }))?.outcome).toBe("open")
  })
})