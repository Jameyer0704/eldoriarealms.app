import { describe, expect, it, vi } from "vitest"
import {
  abilityModifier,
  armorClass,
  resolveProgression,
  rollHitPointIncrease,
  shouldLevelUp,
  startingHitPoints,
  xpForNextLevel,
  xpForAward,
  xpProgress,
} from "@/lib/game/progression"

describe("progression rules", () => {
  it("uses the same server dice as other rolls when no test roller is provided", () => {
    const random = vi.spyOn(crypto, "getRandomValues").mockImplementation((array) => {
      if (array instanceof Uint32Array) array.fill(0xffffffff)
      return array
    })
    try {
      expect(rollHitPointIncrease(14, 6)).toBe(8)
      expect(random).toHaveBeenCalledOnce()
    } finally {
      random.mockRestore()
    }
  })

  it("calculates standard ability modifiers", () => {
    expect(abilityModifier(8)).toBe(-1)
    expect(abilityModifier(10)).toBe(0)
    expect(abilityModifier(15)).toBe(2)
  })

  it("derives starting hit points and armor class", () => {
    expect(startingHitPoints(14)).toBe(12)
    expect(armorClass(16, 2, 2)).toBe(17)
  })

  it("calculates level thresholds", () => {
    expect(xpForNextLevel(3)).toBe(3000)
    expect(shouldLevelUp(3, 2999)).toBe(false)
    expect(shouldLevelUp(3, 3000)).toBe(true)
    expect(shouldLevelUp(20, 999999)).toBe(false)
  })

  it("never returns less than one hit point on level up", () => {
    expect(rollHitPointIncrease(3, 6, () => 0)).toBe(1)
  })
})

const wizard = {
  level: 1,
  character_class: "Wizard",
  constitution: 14,
  hit_points: 4,
  max_hit_points: 8,
  is_dying: false,
  experience_points: 950,
  spell_slots: { "1": 1 },
  spell_slots_max: { "1": 2 },
}

describe("combat and story progression", () => {
  it("tapers the starting boost, applies Hard once and bounds a single award", () => {
    expect([1, 2, 3, 19, 20].map((level) => xpForAward(level, 100, "standard"))).toEqual([
      120, 110, 100, 100, 0,
    ])
    expect(xpForAward(1, 100, "hard")).toBe(150)
    expect(xpForAward(5, 1000000, "hard")).toBe(750)
    for (const bad of [-5, 0, Infinity, NaN, 1.5]) expect(xpForAward(1, bad, "standard")).toBe(0)
  })

  it("applies damage to the leveled HP and preserves missing HP and spent slots", () => {
    const sheet = resolveProgression(wizard, { xp: 100, damage: 5 }, () => 0.99)
    expect(sheet).toMatchObject({
      level: 2,
      experience_points: 1050,
      max_hit_points: 16,
      hit_points: 7,
      spell_slots: { "1": 2 },
      spell_slots_max: { "1": 3 },
    })
    expect(xpProgress(sheet.level, sheet.experience_points)).toBe(0.05)
  })

  it("catches up every earned level in one pass, including spell tiers and class hit dice", () => {
    const sheet = resolveProgression({ ...wizard, experience_points: 2999 }, { xp: 1 }, () => 0)
    expect(sheet).toMatchObject({
      level: 4,
      experience_points: 3000,
      max_hit_points: 17,
      hit_points: 13,
      spell_slots: { "1": 3, "2": 3 },
      spell_slots_max: { "1": 4, "2": 3 },
    })
    expect(resolveProgression({ ...wizard, ...sheet }, { xp: 0 })).toEqual(sheet)
  })

  it("moves unspent pact slots up a rank without replenishing spent ones", () => {
    const next = resolveProgression(
      { ...wizard, character_class: "Warlock", level: 2, experience_points: 1999 },
      { xp: 1 },
    )
    expect(next.spell_slots_max).toEqual({ "2": 2 })
    expect(next.spell_slots).toEqual({ "2": 1 })
  })

  it("cannot revive a dying player through XP or level past 20", () => {
    const dying = { ...wizard, level: 19, hit_points: 0, is_dying: true, experience_points: 18990 }
    const sheet = resolveProgression(dying, { xp: 150 })
    expect(sheet.level).toBe(20)
    expect(sheet.hit_points).toBe(0)
    expect(xpProgress(sheet.level, sheet.experience_points)).toBe(1)
    const veteran = { ...dying, ...sheet, experience_points: 21000 }
    expect(resolveProgression(veteran, { xp: 100 }).experience_points).toBe(21000)
  })
})
