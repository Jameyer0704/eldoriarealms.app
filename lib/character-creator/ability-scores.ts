import {
  abilityModifier,
  abilityScoresWithBonuses,
  classAbilityBonuses,
  racialAbilityBonuses,
  type AbilityScores,
} from "@/lib/game/progression"
import type { CharacterClass, CharacterRace } from "@/lib/types"

export function raceKeyFromCharacterRace(race: CharacterRace | string): string {
  return race.toLowerCase().replace(/[\s-]/g, "_")
}

export function effectiveAbilityScores(
  base: AbilityScores,
  race: CharacterRace | null,
  characterClass: CharacterClass | null,
): AbilityScores {
  if (!race || !characterClass) return { ...base }
  return abilityScoresWithBonuses(base, raceKeyFromCharacterRace(race), characterClass)
}

export function racialBonusesForRace(race: CharacterRace | null): Record<string, number> {
  if (!race) return {}
  return racialAbilityBonuses(raceKeyFromCharacterRace(race))
}

export function classBonusesForClass(characterClass: CharacterClass | null): Record<string, number> {
  if (!characterClass) return {}
  return classAbilityBonuses(characterClass)
}

const STAT_KEYS: (keyof AbilityScores)[] = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
]

const SHORT_BY_FULL: Record<keyof AbilityScores, string> = {
  strength: "str",
  dexterity: "dex",
  constitution: "con",
  intelligence: "int",
  wisdom: "wis",
  charisma: "cha",
}

export function bonusForStat(
  stat: keyof AbilityScores,
  race: CharacterRace | null,
  characterClass: CharacterClass | null,
): number {
  const short = SHORT_BY_FULL[stat]
  const racial = racialBonusesForRace(race)
  const classB = classBonusesForClass(characterClass)
  return (racial[short] ?? 0) + (classB[short] ?? 0)
}

export function formatModifier(score: number): string {
  const mod = abilityModifier(score)
  return mod >= 0 ? `+${mod}` : `${mod}`
}

export { STAT_KEYS }

/** Same final scores as `createCharacter` persists (for UI previews). */
export function previewFinalAbilityScores(input: {
  character_race: CharacterRace
  character_class: CharacterClass
} & AbilityScores): AbilityScores {
  return abilityScoresWithBonuses(
    input,
    raceKeyFromCharacterRace(input.character_race),
    input.character_class,
  )
}