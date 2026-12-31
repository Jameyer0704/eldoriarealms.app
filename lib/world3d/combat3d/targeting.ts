import { rollAttack } from "@/lib/game/combat"
import { proficiencyBonus } from "@/lib/game/progression"
import { spellcastingModifier } from "@/lib/game/combat/weapons"
import type { CombatFighter, CombatPlayerSnapshot, CombatSpellOption } from "@/lib/game/combat/types"
import { DEFAULT_SPELL_RANGE_CELLS, MELEE_REACH_CELLS, chebyshev } from "@/lib/world3d/combat3d/grid"
import type { CombatSpellProfile, GridCell } from "@/lib/world3d/combat3d/types"

export const SPELL_PROFILES: Record<string, CombatSpellProfile> = {
  fire_bolt: { id: "fire_bolt", rangeCells: 12, aoeRadius: 1, targeting: "enemy" },
  magic_missile: { id: "magic_missile", rangeCells: 12, aoeRadius: 0, targeting: "enemy" },
  cure_wounds: { id: "cure_wounds", rangeCells: 1, aoeRadius: 0, targeting: "self" },
}

export function spellProfile(spell: CombatSpellOption | string): CombatSpellProfile {
  const id = typeof spell === "string" ? spell : spell.id
  if (SPELL_PROFILES[id]) return SPELL_PROFILES[id]!
  if (typeof spell !== "string" && spell.healing) {
    return { id, rangeCells: 1, aoeRadius: 0, targeting: "self" }
  }
  return { id, rangeCells: DEFAULT_SPELL_RANGE_CELLS, aoeRadius: spell && typeof spell !== "string" && !spell.attack ? 1 : 0, targeting: "enemy" }
}

/** Preview only. Actual hit/miss still comes from the authoritative resolver. */
export function previewHitChance(attackBonus: number, targetAc: number): number {
  let hits = 0
  for (let face = 1; face <= 20; face++) {
    if (rollAttack(face, attackBonus, targetAc).hit) hits += 1
  }
  return hits / 20
}

export function formatHitChance(chance: number): string {
  return `${Math.round(chance * 100)}%`
}

export function playerSpellAttackBonus(player: CombatPlayerSnapshot): number {
  return spellcastingModifier(player) + proficiencyBonus(player.level)
}

export function inMeleeRange(from: GridCell, to: GridCell, reach = MELEE_REACH_CELLS): boolean {
  const distance = chebyshev(from, to)
  return distance > 0 && distance <= reach
}

export function inSpellRange(from: GridCell, to: GridCell, rangeCells: number): boolean {
  const distance = chebyshev(from, to)
  return distance > 0 && distance <= rangeCells
}

export function livingEnemyAt(
  fighters: CombatFighter[],
  cells: Record<string, GridCell>,
  cell: GridCell,
): CombatFighter | undefined {
  return fighters.find((fighter) => {
    if (fighter.team !== "enemy" || fighter.hp <= 0) return false
    const at = cells[fighter.id]
    return Boolean(at && at.row === cell.row && at.col === cell.col)
  })
}

export function nearestLivingEnemy(
  fighters: CombatFighter[],
  cells: Record<string, GridCell>,
  from: GridCell,
): CombatFighter | undefined {
  let best: CombatFighter | undefined
  let bestDist = Infinity
  for (const fighter of fighters) {
    if (fighter.team !== "enemy" || fighter.hp <= 0) continue
    const at = cells[fighter.id]
    if (!at) continue
    const dist = chebyshev(from, at)
    if (dist < bestDist) {
      best = fighter
      bestDist = dist
    }
  }
  return best
}
