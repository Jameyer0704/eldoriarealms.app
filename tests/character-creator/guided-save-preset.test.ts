import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { STORY_ARCHETYPES } from "@/components/character-creator/story-archetypes"
import { guidedPresetCardStats, guidedPresetSaveFields } from "@/lib/character-creator/guided-save"
import { abilityScoresWithBonuses } from "@/lib/game/progression"
import { raceKeyFromCharacterRace } from "@/lib/character-creator/ability-scores"

const repoRoot = path.resolve(import.meta.dirname, "../..")

describe("guided preset save matches the card", () => {
  it.each(STORY_ARCHETYPES.map((row) => [row.id, row] as const))(
    "%s card race and stats equal the saved race and stats",
    (_id, row) => {
      const cardRace = row.preset.character_race
      const cardStats = guidedPresetCardStats(row.preset)
      const saved = guidedPresetSaveFields(row.preset)

      expect(saved.character_race).toBe(cardRace)
      expect(saved.character_class).toBe(row.preset.character_class)
      expect(saved.strength).toBe(row.preset.strength)
      expect(saved.dexterity).toBe(row.preset.dexterity)
      expect(saved.constitution).toBe(row.preset.constitution)
      expect(saved.intelligence).toBe(row.preset.intelligence)
      expect(saved.wisdom).toBe(row.preset.wisdom)
      expect(saved.charisma).toBe(row.preset.charisma)

      const persisted = abilityScoresWithBonuses(
        {
          strength: saved.strength,
          dexterity: saved.dexterity,
          constitution: saved.constitution,
          intelligence: saved.intelligence,
          wisdom: saved.wisdom,
          charisma: saved.charisma,
        },
        raceKeyFromCharacterRace(saved.character_race),
        saved.character_class,
      )
      expect(persisted).toEqual(cardStats)
    },
  )

  it("keeps Enchantress as Half-Elf with the card scores, not Elf lineage scores", () => {
    const enchantress = STORY_ARCHETYPES.find((row) => row.id === "enchantress")!
    const saved = guidedPresetSaveFields(enchantress.preset)
    const persisted = abilityScoresWithBonuses(
      {
        strength: saved.strength,
        dexterity: saved.dexterity,
        constitution: saved.constitution,
        intelligence: saved.intelligence,
        wisdom: saved.wisdom,
        charisma: saved.charisma,
      },
      raceKeyFromCharacterRace(saved.character_race),
      saved.character_class,
    )
    expect(saved.character_race).toBe("Half-Elf")
    expect(persisted.strength).toBe(9)
    expect(persisted.dexterity).toBe(13)
    expect(persisted.charisma).toBe(18)
  })

  it("guided creator saves preset.character_race and preset scores", () => {
    const src = readFileSync(path.join(repoRoot, "components/character-creator.tsx"), "utf8")
    expect(src).toContain("guidedPresetSaveFields(preset)")
    expect(src).toContain("character_race: saved.character_race")
    expect(src).not.toContain("characterRaceForCreateCharacter")
  })
})
