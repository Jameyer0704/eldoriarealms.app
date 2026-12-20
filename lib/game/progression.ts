import { CANONICAL_CLASSES, CANONICAL_RACES } from "@/lib/game/content"
import { slotsForLevel } from "@/lib/game/spell-slots"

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
 * XP curve — DELIBERATE HOUSE RULE (documented in docs/GAME_RULES.md):
 * level × 1000 XP per level instead of the SRD table. Chosen for a smooth,
 * predictable pace in AI-narrated sessions where the DM awards XP in small
 * increments; the SRD's steep late-game curve would stall progression.
 */
export function xpForNextLevel(level: number): number {
  return Math.max(1, level) * 1000
}

export function shouldLevelUp(level: number, experiencePoints: number): boolean {
  return level < 20 && experiencePoints >= xpForNextLevel(level)
}

/**
 * XP accumulated into the *current* level (i.e. since the last level-up).
 * Consistent with `shouldLevelUp`: a character reaches level N after earning
 * xpForNextLevel(N-1) total XP, so the floor of the current level is the sum
 * of all previous thresholds.
 *
 * xpFloorForLevel(1) = 0
 * xpFloorForLevel(2) = 1000  (level 1 threshold)
 * xpFloorForLevel(3) = 3000  (1000 + 2000)
 */
export function xpFloorForLevel(level: number): number {
  // Total XP at which a character has just reached `level`. Consistent with
  // shouldLevelUp (advance from level L once total XP >= xpForNextLevel(L)),
  // so the floor of level L is the threshold crossed to get here: (L-1)*1000.
  return level <= 1 ? 0 : xpForNextLevel(level - 1)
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

export function rollHitPointIncrease(constitution: number, hitDie = 10, random: () => number = Math.random): number {
  return Math.max(1, Math.floor(random() * hitDie) + 1 + abilityModifier(constitution))
}

