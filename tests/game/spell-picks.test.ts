import { describe, expect, it } from "vitest"
import { recommendedSpellsForClass, spellsPickStatus, SPELLS_REQUIRED_COUNT } from "@/lib/game/spell-picks"

describe("spell picks", () => {
  it("recommends five spells for sorcerer", () => {
    expect(recommendedSpellsForClass("Sorcerer")).toHaveLength(SPELLS_REQUIRED_COUNT)
  })

  it("formats pick counter", () => {
    expect(spellsPickStatus(3, 5)).toBe("Pick 2 more spells (3/5)")
    expect(spellsPickStatus(5, 5)).toBe("All set (5/5)")
  })
})