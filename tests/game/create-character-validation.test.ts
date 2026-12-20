import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { parseCreateCharacterActionInput } from "@/lib/game/schemas"
import { STORY_ARCHETYPES } from "@/components/character-creator/story-archetypes"

const valid = {
  character_class: "Wizard",
  character_race: "Elf",
  spells: ["Mage Hand", "Shield"],
  strength: 8,
  dexterity: 14,
  constitution: 12,
  intelligence: 15,
  wisdom: 13,
  charisma: 10,
}

describe("createCharacter server validation", () => {
  it("accepts every guided preset class, race, scores, and spells", () => {
    for (const row of STORY_ARCHETYPES) {
      expect(() =>
        parseCreateCharacterActionInput({
          character_class: row.preset.character_class,
          character_race: row.preset.character_race,
          spells: [...row.preset.spells],
          strength: row.preset.strength,
          dexterity: row.preset.dexterity,
          constitution: row.preset.constitution,
          intelligence: row.preset.intelligence,
          wisdom: row.preset.wisdom,
          charisma: row.preset.charisma,
        }),
      ).not.toThrow()
    }
  })

  it("rejects an unknown race, out-of-range scores, and foreign spells", () => {
    expect(() => parseCreateCharacterActionInput({ ...valid, character_race: "Nope" })).toThrow(
      "Character details are invalid.",
    )
    expect(() => parseCreateCharacterActionInput({ ...valid, character_class: "Nope" })).toThrow(
      "Character details are invalid.",
    )
    expect(() => parseCreateCharacterActionInput({ ...valid, strength: 99 })).toThrow(
      "Character details are invalid.",
    )
    expect(() => parseCreateCharacterActionInput({ ...valid, charisma: 2 })).toThrow(
      "Character details are invalid.",
    )
    expect(() => parseCreateCharacterActionInput({ ...valid, spells: ["Eldritch Blast"] })).toThrow(
      "Those spells are not available to this class.",
    )
    expect(() =>
      parseCreateCharacterActionInput({
        ...valid,
        character_class: "Fighter",
        spells: ["Shield"],
      }),
    ).toThrow("Those spells are not available to this class.")
  })

  it("createCharacter parses class, race, scores, and spells before writing", () => {
    const src = readFileSync("app/actions/character-actions.ts", "utf8")
    expect(src).toContain("parseCreateCharacterActionInput(data)")
  })
})
