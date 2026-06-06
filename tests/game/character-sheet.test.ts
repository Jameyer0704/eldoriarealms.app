import { describe, expect, it } from "vitest"
import {
  xpForNextLevel,
  xpFloorForLevel,
  xpProgress,
  proficiencyBonus,
  shouldLevelUp,
} from "@/lib/game/progression"
import { calculateSkillBonus, getAllSkillBonuses } from "@/lib/game/skills"
import type { Proficiencies } from "@/lib/game/skills"

// ── XP Curve ────────────────────────────────────────────────────────────────
// Canonical formula: xpForNextLevel(L) = L * 1000
// xpFloorForLevel(L) = sum of xpForNextLevel(1..L-1)
//   = 0 + 1000 + 2000 + ... + (L-1)*1000
//   = 1000 * (L-1)*L/2

describe("xpForNextLevel", () => {
  it("returns level * 1000", () => {
    expect(xpForNextLevel(1)).toBe(1000)
    expect(xpForNextLevel(5)).toBe(5000)
    expect(xpForNextLevel(10)).toBe(10000)
    expect(xpForNextLevel(20)).toBe(20000)
  })

  it("clamps level to a minimum of 1 (level 0 → 1000)", () => {
    expect(xpForNextLevel(0)).toBe(1000)
  })
})

describe("xpFloorForLevel", () => {
  it("level 1 floor is 0 (no XP required before the first level)", () => {
    expect(xpFloorForLevel(1)).toBe(0)
  })

  it("level 2 floor equals the level-1 threshold (1000)", () => {
    // To reach level 2 you need xpForNextLevel(1) = 1000 total XP
    expect(xpFloorForLevel(2)).toBe(1000)
  })

  it("level 3 floor equals the level-2 threshold (2000)", () => {
    expect(xpFloorForLevel(3)).toBe(2000)
  })

  it("level 4 floor equals the level-3 threshold (3000)", () => {
    expect(xpFloorForLevel(4)).toBe(3000)
  })

  it("is consistent with shouldLevelUp: floor(L) is the minimum XP to have reached level L", () => {
    // At xpFloorForLevel(4) = 6000, a level-3 character should level up
    expect(shouldLevelUp(3, xpFloorForLevel(4))).toBe(true)
    // One below: level-3 should NOT level up
    expect(shouldLevelUp(3, xpFloorForLevel(4) - 1)).toBe(false)
  })
})

describe("xpProgress", () => {
  it("returns 0 at the exact floor of a level", () => {
    // Level 2 starts at 1000 XP
    expect(xpProgress(2, 1000)).toBe(0)
  })

  it("returns 0.5 at the halfway point of a level", () => {
    // Level 2 spans [1000, 2000); midpoint is 1500.
    expect(xpProgress(2, 1500)).toBe(0.5)
  })

  it("returns exactly 1.0 at the level-up boundary", () => {
    // Level 2 → 3 at xpForNextLevel(2) = 2000 total XP
    expect(xpProgress(2, 2000)).toBe(1)
  })

  it("clamps to 1.0 when XP exceeds next level threshold", () => {
    expect(xpProgress(2, 5000)).toBe(1)
  })

  it("returns 1.0 for max level (level 20)", () => {
    expect(xpProgress(20, 999999)).toBe(1)
  })

  it("level 1: 0 XP → 0% progress; 500 XP → 50%; 1000 XP → 100%", () => {
    expect(xpProgress(1, 0)).toBe(0)
    expect(xpProgress(1, 500)).toBe(0.5)
    expect(xpProgress(1, 1000)).toBe(1)
  })

  it("progress never goes negative when XP is below the floor (shouldn't happen in practice)", () => {
    // Edge case: XP less than floor due to hypothetical data inconsistency
    // Math.max(0, xp - floor) guards this
    expect(xpProgress(3, 500)).toBe(0)
  })
})

// ── Proficiency Bonus ────────────────────────────────────────────────────────
describe("proficiencyBonus", () => {
  it("returns +2 at levels 1–4", () => {
    expect(proficiencyBonus(1)).toBe(2)
    expect(proficiencyBonus(4)).toBe(2)
  })

  it("returns +3 at levels 5–8", () => {
    expect(proficiencyBonus(5)).toBe(3)
    expect(proficiencyBonus(8)).toBe(3)
  })

  it("returns +4 at levels 9–12", () => {
    expect(proficiencyBonus(9)).toBe(4)
    expect(proficiencyBonus(12)).toBe(4)
  })

  it("returns +5 at levels 13–16", () => {
    expect(proficiencyBonus(13)).toBe(5)
    expect(proficiencyBonus(16)).toBe(5)
  })

  it("returns +6 at levels 17–20", () => {
    expect(proficiencyBonus(17)).toBe(6)
    expect(proficiencyBonus(20)).toBe(6)
  })

  it("matches the inline formula used in game-engine-actions.ts", () => {
    // game-engine-actions.ts uses: level < 5 ? 2 : level < 9 ? 3 : level < 13 ? 4 : level < 17 ? 5 : 6
    const legacyFormula = (level: number) =>
      level < 5 ? 2 : level < 9 ? 3 : level < 13 ? 4 : level < 17 ? 5 : 6
    for (let l = 1; l <= 20; l++) {
      expect(proficiencyBonus(l)).toBe(legacyFormula(l))
    }
  })
})

// ── Skill Bonuses ────────────────────────────────────────────────────────────
describe("calculateSkillBonus", () => {
  const emptyProficiencies: Proficiencies = {
    skills: [],
    savingThrows: [],
    weapons: [],
    armor: [],
    tools: [],
    languages: [],
  }

  it("returns raw ability modifier when not proficient", () => {
    // WIS 14 → mod +2; no proficiency
    const result = calculateSkillBonus("Fighter", emptyProficiencies, 2, 2, "perception")
    expect(result.bonus).toBe(2)
    expect(result.isProficient).toBe(false)
    expect(result.ability).toBe("wisdom")
  })

  it("adds proficiency bonus when the skill is listed as proficient", () => {
    const withPerception: Proficiencies = { ...emptyProficiencies, skills: ["perception"] }
    // WIS mod +2, proficiency +3 → total +5
    const result = calculateSkillBonus("Fighter", withPerception, 2, 3, "perception")
    expect(result.bonus).toBe(5)
    expect(result.isProficient).toBe(true)
  })

  it("returns negative bonus for a low ability score and no proficiency", () => {
    // STR 8 → mod -1; Athletics
    const result = calculateSkillBonus("Wizard", emptyProficiencies, -1, 2, "athletics")
    expect(result.bonus).toBe(-1)
  })
})

describe("getAllSkillBonuses", () => {
  const emptyProficiencies: Proficiencies = {
    skills: [],
    savingThrows: [],
    weapons: [],
    armor: [],
    tools: [],
    languages: [],
  }

  it("returns 18 skills (all D&D 5e skills)", () => {
    const abilityMods = {
      strength: 0, dexterity: 0, constitution: 0,
      intelligence: 0, wisdom: 0, charisma: 0,
    }
    const result = getAllSkillBonuses("Fighter", emptyProficiencies, abilityMods, 2)
    expect(result).toHaveLength(18)
  })

  it("maps perception to wisdom ability", () => {
    const abilityMods = {
      strength: 0, dexterity: 0, constitution: 0,
      intelligence: 0, wisdom: 3, charisma: 0,
    }
    const result = getAllSkillBonuses("Cleric", emptyProficiencies, abilityMods, 2)
    const perception = result.find((s) => s.name === "perception")!
    expect(perception.ability).toBe("wisdom")
    expect(perception.bonus).toBe(3)
  })
})
