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

export function startingHitPoints(constitution: number, baseHitDie = 10): number {
  return Math.max(1, baseHitDie + abilityModifier(constitution))
}

export function armorClass(dexterity: number, armorBonus = 0, shieldBonus = 0): number {
  return 10 + abilityModifier(dexterity) + armorBonus + shieldBonus
}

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

