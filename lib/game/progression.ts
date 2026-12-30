import { CANONICAL_CLASSES, CANONICAL_RACES } from "@/lib/game/content"
import { roll } from "@/lib/game/dice"
import { scaleXpGain, type DifficultyMode } from "@/lib/game/difficulty"
import { slotsForLevel, type SlotMap } from "@/lib/game/spell-slots"

export type AbilityScores = {
  strength: number
  dexterity: number
  constitution: number
  intelligence: number
  wisdom: number
  charisma: number
}

export function abilityModifier(score: number): number {
  return Math.floor((score - 10) / 2)
}

export function startingHitPoints(constitution: number, hitDie = 10): number {
  return Math.max(1, hitDie + abilityModifier(constitution))
}

export function armorClass(dexterity: number, armorBonus = 0, shieldBonus = 0): number {
  return 10 + abilityModifier(dexterity) + armorBonus + shieldBonus
}

/**
 * Calculate starting armor class using D&D 5e rules.
 * - Heavy armor: fixed AC (no dex bonus)
 * - Medium armor: base AC + min(dexMod, 2)
 * - Light armor: base AC + dexMod
 * - Barbarian unarmored: 10 + dexMod + conMod
 * - Monk unarmored: 10 + dexMod + wisMod
 * - No armor (others): 10 + dexMod
 * - Shield adds +2
 */
export function startingArmorClass(opts: {
  dexMod: number
  conMod: number
  wisMod: number
  charClass: string
  equippedArmor?: { armorBonus: number; maxDexBonus?: number; category: string }
  hasShield?: boolean
}): number {
  const { dexMod, conMod, wisMod, charClass, equippedArmor, hasShield } = opts
  const shieldBonus = hasShield ? 2 : 0

  if (equippedArmor) {
    const { armorBonus, maxDexBonus, category } = equippedArmor
    let baseAC: number
    if (category === "heavy") {
      baseAC = armorBonus
    } else if (category === "medium") {
      baseAC = armorBonus + Math.min(dexMod, maxDexBonus ?? 2)
    } else {
      // light
      baseAC = armorBonus + dexMod
    }
    return baseAC + shieldBonus
  }

  // Unarmored
  const cls = charClass.toLowerCase()
  if (cls === "barbarian") {
    return 10 + dexMod + conMod + shieldBonus
  }
  if (cls === "monk") {
    return 10 + dexMod + wisMod + shieldBonus
  }
  return 10 + dexMod + shieldBonus
}

/**
 * Derive racial ability score bonuses from CANONICAL_RACES.
 * Returns a map of lowercase short stat key (str/dex/con/int/wis/cha) → total bonus amount.
 * Falls back to {} for unknown races.
 */
export function racialAbilityBonuses(race: string): Record<string, number> {
  const abilityKeyMap: Record<string, string> = {
    strength: "str",
    dexterity: "dex",
    constitution: "con",
    intelligence: "int",
    wisdom: "wis",
    charisma: "cha",
  }

  const raceDef = CANONICAL_RACES[race.toLowerCase().replace(/[\s-]/g, "_")]
  if (!raceDef) return {}

  const bonuses: Record<string, number> = {}
  for (const asi of raceDef.abilityScoreIncreases) {
    const key = abilityKeyMap[asi.ability.toLowerCase()]
    if (key) {
      bonuses[key] = (bonuses[key] ?? 0) + asi.increase
    }
  }
  return bonuses
}

const ABILITY_TO_SHORT: Record<string, keyof AbilityScores> = {
  strength: "strength",
  dexterity: "dexterity",
  constitution: "constitution",
  intelligence: "intelligence",
  wisdom: "wisdom",
  charisma: "charisma",
}

const SHORT_TO_ABILITY: Record<string, keyof AbilityScores> = {
  str: "strength",
  dex: "dexterity",
  con: "constitution",
  int: "intelligence",
  wis: "wisdom",
  cha: "charisma",
}

/**
 * Level-1 class training: +1 to each primary ability listed on the class.
 * Mirrors the creator UI so Dragonborn/Wizard (and every combo) match the saved sheet.
 */
export function classAbilityBonuses(charClass: string): Record<string, number> {
  const classDef = CANONICAL_CLASSES[charClass.toLowerCase()]
  if (!classDef) return {}
  const bonuses: Record<string, number> = {}
  for (const ability of classDef.primaryAbility) {
    const full = ABILITY_TO_SHORT[ability.toLowerCase()]
    if (!full) continue
    const short = full === "strength" ? "str" : full === "dexterity" ? "dex" : full === "constitution" ? "con" : full === "intelligence" ? "int" : full === "wisdom" ? "wis" : "cha"
    bonuses[short] = (bonuses[short] ?? 0) + 1
  }
  return bonuses
}

/** Apply racial then class bonuses (cap 20), same order as character creation. */
export function abilityScoresWithBonuses(
  base: AbilityScores,
  race: string,
  charClass: string,
): AbilityScores {
  const merged = { ...base }
  const apply = (bonuses: Record<string, number>) => {
    for (const [short, amount] of Object.entries(bonuses)) {
      const full = SHORT_TO_ABILITY[short]
      if (full) merged[full] = Math.min(20, merged[full] + amount)
    }
  }
  apply(racialAbilityBonuses(race))
  apply(classAbilityBonuses(charClass))
  return merged
}

/**
 * Starting spell slots for a level-1 character.
 * Full casters: {"1": 2}; Warlock: {"1": 1}; Half-casters and non-casters: {}
 * Delegates to the complete SRD table in lib/game/spell-slots.ts.
 */
export function spellSlotsForLevel1(charClass: string): Record<string, number> {
  return slotsForLevel(charClass, 1)
}

/**
 * The house rule in docs/GAME_RULES.md uses a cumulative XP threshold.
 * Each new level requires another 1,000 XP. Existing saves keep their progress.
 */
export function xpForNextLevel(level: number): number {
  return Math.max(1, level) * 1000
}

export function shouldLevelUp(level: number, experiencePoints: number): boolean {
  return level < 20 && experiencePoints >= xpForNextLevel(level)
}

/** Cumulative XP on entering a level. Level 3 starts at 2,000 XP. */
export function xpFloorForLevel(level: number): number {
  return level <= 1 ? 0 : xpForNextLevel(level - 1)
}

/** Ease the first two levels. Bound a turn to a major quest before the Hard bonus. */
export function xpForAward(level: number, base: number, mode: DifficultyMode): number {
  if (level >= 20 || !Number.isSafeInteger(base) || base <= 0) return 0
  const percent = level === 1 ? 120 : level === 2 ? 110 : 100
  return scaleXpGain(mode, Math.min(600, Math.floor((base * percent) / 100)))
}

type ProgressionSheet = {
  level: number
  experience_points: number
  constitution: number
  character_class: string | null
  hit_points: number
  max_hit_points: number
  is_dying: boolean
  spell_slots: SlotMap
  spell_slots_max: SlotMap
}

/** Resolve earned XP and damage from the same snapshot. Both amounts are already scaled. */
export function resolveProgression(
  player: ProgressionSheet,
  { xp, damage = 0 }: { xp: number; damage?: number },
  random?: () => number,
) {
  const cls = player.character_class?.toLowerCase() ?? ""
  const experience = player.experience_points + (player.level < 20 ? xp : 0)
  let level = player.level
  let gained = 0
  while (shouldLevelUp(level, experience)) {
    gained += rollHitPointIncrease(player.constitution, CANONICAL_CLASSES[cls]?.hitDie ?? 10, random)
    level++
  }
  let slots = player.spell_slots
  let maxSlots = player.spell_slots_max
  if (level > player.level) {
    // Pact slots all move to the new rank together. Count expenditures at the old rank.
    const previous = Object.keys(maxSlots).length ? maxSlots : slotsForLevel(cls, player.level)
    maxSlots = slotsForLevel(cls, level)
    slots = {}
    for (const [rank, max] of Object.entries(maxSlots)) {
      const oldRank = cls === "warlock" ? Object.keys(previous)[0] : rank
      const spent = Math.max(0, (previous[oldRank] ?? 0) - (player.spell_slots[oldRank] ?? 0))
      slots[rank] = Math.max(0, max - spent)
    }
  }
  return {
    level,
    experience_points: experience,
    max_hit_points: player.max_hit_points + gained,
    hit_points: player.is_dying ? 0 : Math.max(0, player.hit_points + gained - damage),
    spell_slots: slots,
    spell_slots_max: maxSlots,
  }
}

/**
 * Progress [0–1] within the current level toward the next level-up.
 * Returns 1.0 for a level-20 character (max level; no further progress).
 */
export function xpProgress(level: number, experiencePoints: number): number {
  if (level >= 20) return 1
  const floor = xpFloorForLevel(level)
  const ceil = xpForNextLevel(level) // total XP needed to advance from this level
  const span = ceil - floor
  if (span <= 0) return 1
  return Math.min(1, Math.max(0, (experiencePoints - floor) / span))
}

/**
 * D&D 5e proficiency bonus by character level.
 * +2 at levels 1–4, +3 at 5–8, +4 at 9–12, +5 at 13–16, +6 at 17–20.
 */
export function proficiencyBonus(level: number): number {
  if (level < 5) return 2
  if (level < 9) return 3
  if (level < 13) return 4
  if (level < 17) return 5
  return 6
}

export function rollHitPointIncrease(constitution: number, hitDie = 10, random?: () => number): number {
  const die = random ? Math.floor(random() * hitDie) + 1 : roll({ expression: `1d${hitDie}`, rollType: "hit_dice" }).total
  return Math.max(1, die + abilityModifier(constitution))
}

