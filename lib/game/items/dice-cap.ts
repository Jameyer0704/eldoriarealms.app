/** Max stacked gear + magic item-style bonuses on one d20 check (items-catalog §1). */
export const MAX_TOTAL_DICE_BONUS = 4

export function clampDiceBonusTotal(raw: number): number {
  if (!Number.isFinite(raw)) return 0
  return Math.min(MAX_TOTAL_DICE_BONUS, Math.max(0, Math.floor(raw)))
}

/**
 * Gear, consumable turn buffs, and spell-style item bonuses share one cap before
 * ability mod / proficiency / bond resonance (magic-system duet is applied separately).
 */
export function combineAndCapDiceBonuses(parts: {
  gear?: number
  consumableBuff?: number
  magicItemBuff?: number
}): number {
  const sum = (parts.gear ?? 0) + (parts.consumableBuff ?? 0) + (parts.magicItemBuff ?? 0)
  return clampDiceBonusTotal(sum)
}