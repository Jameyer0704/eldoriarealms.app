import { rollAttack } from "@/lib/game/combat"
import { combineAndCapDiceBonuses } from "@/lib/game/items/dice-cap"

export function needsToHitRoll(targetAc: number, modifier: number): number {
  return Math.min(20, Math.max(2, targetAc - modifier))
}

/** Fraction of d20 faces that hit (nat 1 miss, nat 20 hit). */
export function attackHitChanceFraction(modifier: number, targetAc: number): number {
  let hits = 0
  for (let face = 1; face <= 20; face++) {
    const r = rollAttack(face, modifier, targetAc)
    if (r.hit) hits++
  }
  return hits / 20
}

export function attackHitChancePercent(modifier: number, targetAc: number): number {
  return Math.round(attackHitChanceFraction(modifier, targetAc) * 100)
}

export function formatAttackHitChanceLine(
  targetName: string,
  modifier: number,
  targetAc: number,
): string {
  const need = needsToHitRoll(targetAc, modifier)
  const sign = modifier >= 0 ? "+" : ""
  const pct = attackHitChancePercent(modifier, targetAc)
  return `${targetName} · d20${sign}${modifier} vs AC ${targetAc} · Needs ${need} or higher · ${pct}% chance`
}

export function resolveAttackModifier(parts: {
  proficiencyAndAbility: number
  gear?: number
  consumableBuff?: number
  magicItemBuff?: number
}): number {
  const gearPart = combineAndCapDiceBonuses({
    gear: parts.gear ?? 0,
    consumableBuff: parts.consumableBuff ?? 0,
    magicItemBuff: parts.magicItemBuff ?? 0,
  })
  return parts.proficiencyAndAbility + gearPart
}