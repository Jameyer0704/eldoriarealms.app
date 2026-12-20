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

const SHORT_TO_DISPLAY: Record<string, string> = {
  str: "STR",
  dex: "DEX",
  con: "CON",
  int: "INT",
  wis: "WIS",
  cha: "CHA",
}

const BONUS_STAT_ORDER: (keyof AbilityScores)[] = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
]

/** e.g. "+2 DEX, +1 INT" — same source as `abilityScoresWithBonuses` racial leg. */
export function formatRacialAbilityBonusLabel(race: CharacterRace | null): string {
  const bonuses = racialBonusesForRace(race)
  const entries = BONUS_STAT_ORDER.map((full, order) => ({
    short: SHORT_BY_FULL[full],
    amount: bonuses[SHORT_BY_FULL[full]] ?? 0,
    order,
  })).filter((entry) => entry.amount > 0)
  entries.sort((a, b) => b.amount - a.amount || a.order - b.order)
  return entries.map((entry) => `+${entry.amount} ${SHORT_TO_DISPLAY[entry.short]}`).join(", ")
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