import { describe, expect, it } from "vitest"
import { clampDiceBonusTotal, combineAndCapDiceBonuses } from "@/lib/game/items/dice-cap"

describe("dice cap", () => {
  it("clamps at four", () => {
    expect(clampDiceBonusTotal(7)).toBe(4)
    expect(clampDiceBonusTotal(-2)).toBe(0)
  })

  it("combines gear magic and consumable streams", () => {
    expect(
      combineAndCapDiceBonuses({ gear: 2, consumableBuff: 2, magicItemBuff: 2 }),
    ).toBe(4)
  })
})