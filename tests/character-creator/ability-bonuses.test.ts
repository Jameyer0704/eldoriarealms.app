import { describe, expect, it } from "vitest"
import { CHARACTER_CLASSES, CHARACTER_RACES } from "@/lib/types"
import {
  abilityScoresWithBonuses,
  classAbilityBonuses,
  racialAbilityBonuses,
  type AbilityScores,
} from "@/lib/game/progression"
import {
  formatRacialAbilityBonusLabel,
  raceKeyFromCharacterRace,
} from "@/lib/character-creator/ability-scores"

const BASE: AbilityScores = {
  strength: 10,
  dexterity: 10,
  constitution: 10,
  intelligence: 10,
  wisdom: 10,
  charisma: 10,
}

describe("character creator ability bonuses", () => {
  it("covers every playable race with racial bonuses from canonical data", () => {
    for (const race of CHARACTER_RACES) {
      const key = raceKeyFromCharacterRace(race)
      const bonuses = racialAbilityBonuses(key)
      if (race === "Human") {
        expect(Object.values(bonuses).reduce((a, b) => a + b, 0)).toBe(6)
      } else {
        expect(Object.keys(bonuses).length).toBeGreaterThan(0)
      }
    }
  })

  it("covers every class with a primary-ability training bonus", () => {
    for (const characterClass of CHARACTER_CLASSES) {
      const bonuses = classAbilityBonuses(characterClass)
      expect(Object.keys(bonuses).length).toBeGreaterThan(0)
    }
  })

  it("applies Dragonborn racial and Wizard class bonuses together", () => {
    const withBonuses = abilityScoresWithBonuses({ ...BASE }, "dragonborn", "wizard")
    expect(withBonuses.strength).toBe(12)
    expect(withBonuses.charisma).toBe(11)
    expect(withBonuses.intelligence).toBe(11)
  })

  it("formats racial bonus labels for race cards", () => {
    expect(formatRacialAbilityBonusLabel("Elf")).toBe("+2 DEX")
    expect(formatRacialAbilityBonusLabel("Tiefling")).toBe("+2 CHA, +1 INT")
    for (const race of CHARACTER_RACES) {
      const label = formatRacialAbilityBonusLabel(race)
      expect(label.length).toBeGreaterThan(0)
    }
  })

  it("matches the Dragonborn + Wizard combo users flagged in QA", () => {
    const base = {
      strength: 13,
      dexterity: 10,
      constitution: 12,
      intelligence: 15,
      wisdom: 10,
      charisma: 8,
    }
    const out = abilityScoresWithBonuses(base, "Dragonborn", "Wizard")
    expect(out.strength).toBe(15)
    expect(out.charisma).toBe(9)
    expect(out.intelligence).toBe(16)
  })
})