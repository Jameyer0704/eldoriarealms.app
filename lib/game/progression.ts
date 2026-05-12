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

export function rollHitPointIncrease(constitution: number, hitDie = 10, random: () => number = Math.random): number {
  return Math.max(1, Math.floor(random() * hitDie) + 1 + abilityModifier(constitution))
}

