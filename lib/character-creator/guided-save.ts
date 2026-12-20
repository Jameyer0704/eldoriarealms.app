import type { CharacterRace, CharacterClass } from "@/lib/types"
import { previewFinalAbilityScores } from "@/lib/character-creator/ability-scores"
import type { AbilityScores } from "@/lib/game/progression"

export interface GuidedPresetSaveSource {
  character_class: CharacterClass
  character_race: CharacterRace
  spells: readonly string[]
  strength: number
  dexterity: number
  constitution: number
  intelligence: number
  wisdom: number
  charisma: number
}

/** Race and base scores persisted for a guided preset — the same values the card shows. */
export function guidedPresetSaveFields(preset: GuidedPresetSaveSource): {
  character_class: CharacterClass
  character_race: CharacterRace
  spells: string[]
} & AbilityScores {
  return {
    character_class: preset.character_class,
    character_race: preset.character_race,
    spells: [...preset.spells],
    strength: preset.strength,
    dexterity: preset.dexterity,
    constitution: preset.constitution,
    intelligence: preset.intelligence,
    wisdom: preset.wisdom,
    charisma: preset.charisma,
  }
}

/** Post-bonus scores the sheet stores after createCharacter applies racial and class ASI. */
export function guidedPresetCardStats(preset: GuidedPresetSaveSource): AbilityScores {
  const scores = previewFinalAbilityScores({
    character_race: preset.character_race,
    character_class: preset.character_class,
    strength: preset.strength,
    dexterity: preset.dexterity,
    constitution: preset.constitution,
    intelligence: preset.intelligence,
    wisdom: preset.wisdom,
    charisma: preset.charisma,
  })
  return {
    strength: scores.strength,
    dexterity: scores.dexterity,
    constitution: scores.constitution,
    intelligence: scores.intelligence,
    wisdom: scores.wisdom,
    charisma: scores.charisma,
  }
}
