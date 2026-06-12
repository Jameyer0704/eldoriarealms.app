import { describe, it, expect } from "vitest"
import { slotsForLevel, maxCastableSpellLevel, isCaster } from "@/lib/game/spell-slots"

describe("slotsForLevel", () => {
  it("full casters follow the SRD table", () => {
    expect(slotsForLevel("Wizard", 1)).toEqual({ "1": 2 })
    expect(slotsForLevel("cleric", 3)).toEqual({ "1": 4, "2": 2 })
    expect(slotsForLevel("Druid", 5)).toEqual({ "1": 4, "2": 3, "3": 2 })
    expect(slotsForLevel("Bard", 9)["5"]).toBe(1)
    expect(slotsForLevel("Sorcerer", 20)["9"]).toBe(1)
  })

  it("every full caster class has slots at level 1 (audit: 6 classes had {})", () => {
    for (const cls of ["Sorcerer", "Bard", "Druid", "Wizard", "Cleric"]) {
      expect(Object.keys(slotsForLevel(cls, 1)).length, cls).toBeGreaterThan(0)
    }
  })

  it("half casters start at level 2", () => {
    expect(slotsForLevel("Paladin", 1)).toEqual({})
    expect(slotsForLevel("Paladin", 2)).toEqual({ "1": 2 })
    expect(slotsForLevel("Ranger", 5)).toEqual({ "1": 4, "2": 2 })
    expect(slotsForLevel("Paladin", 17)).toEqual({ "1": 4, "2": 3, "3": 3, "4": 3, "5": 1 })
  })

  it("warlock pact magic: few slots, all the same rising level", () => {
    expect(slotsForLevel("Warlock", 1)).toEqual({ "1": 1 })
    expect(slotsForLevel("Warlock", 2)).toEqual({ "1": 2 })
    expect(slotsForLevel("Warlock", 5)).toEqual({ "3": 2 })
    expect(slotsForLevel("Warlock", 11)).toEqual({ "5": 3 })
    expect(slotsForLevel("Warlock", 17)).toEqual({ "5": 4 })
  })

  it("non-casters get no slots", () => {
    expect(slotsForLevel("Fighter", 10)).toEqual({})
    expect(slotsForLevel("Barbarian", 20)).toEqual({})
    expect(slotsForLevel("Rogue", 5)).toEqual({})
    expect(slotsForLevel("Monk", 5)).toEqual({})
  })

  it("clamps out-of-range levels", () => {
    expect(slotsForLevel("Wizard", 0)).toEqual(slotsForLevel("Wizard", 1))
    expect(slotsForLevel("Wizard", 25)).toEqual(slotsForLevel("Wizard", 20))
  })
})

describe("maxCastableSpellLevel", () => {
  it("matches the highest slot level", () => {
    expect(maxCastableSpellLevel("Wizard", 1)).toBe(1)
    expect(maxCastableSpellLevel("Wizard", 17)).toBe(9)
    expect(maxCastableSpellLevel("Paladin", 1)).toBe(0)
    expect(maxCastableSpellLevel("Warlock", 5)).toBe(3)
    expect(maxCastableSpellLevel("Fighter", 20)).toBe(0)
  })
})

describe("isCaster", () => {
  it("classifies all 12 classes", () => {
    for (const cls of ["Wizard", "Cleric", "Druid", "Bard", "Sorcerer", "Paladin", "Ranger", "Warlock"]) {
      expect(isCaster(cls), cls).toBe(true)
    }
    for (const cls of ["Fighter", "Barbarian", "Rogue", "Monk"]) {
      expect(isCaster(cls), cls).toBe(false)
    }
  })
})
