import type { CombatEncounter, CombatFeedback } from "@/lib/game/combat/types"
import { cellToWorld } from "@/lib/world3d/combat3d/grid"
import type { CombatFloat, CombatGridDef, GridCell } from "@/lib/world3d/combat3d/types"

let floatSeq = 0

export function nextFloatId(): string {
  floatSeq += 1
  return `float-${floatSeq}`
}

export function floatFromFeedback(
  feedback: CombatFeedback,
  encounter: CombatEncounter,
  grid: CombatGridDef,
  cells: Record<string, GridCell>,
  crit = false,
): CombatFloat | null {
  const target =
    encounter.fighters.find((fighter) => fighter.name === feedback.targetName) ??
    encounter.fighters.find((fighter) => fighter.team === "enemy")
  if (!target) return null
  const cell = cells[target.id]
  if (!cell) return null
  const position = cellToWorld(grid, cell, 3.45)
  if (feedback.kind === "miss") {
    return {
      id: nextFloatId(),
      kind: "miss",
      text: "Miss",
      targetId: target.id,
      position,
      bornAt: Date.now(),
    }
  }
  if (feedback.kind === "heal") {
    return {
      id: nextFloatId(),
      kind: "heal",
      text: `+${feedback.amount ?? 0}`,
      amount: feedback.amount,
      targetId: target.id,
      position,
      bornAt: Date.now(),
    }
  }
  if (feedback.kind === "damage") {
    return {
      id: nextFloatId(),
      kind: crit ? "crit" : "damage",
      text: crit ? `${feedback.amount ?? 0}!` : `${feedback.amount ?? 0}`,
      amount: feedback.amount,
      targetId: target.id,
      position,
      bornAt: Date.now(),
    }
  }
  return {
    id: nextFloatId(),
    kind: "info",
    text: feedback.text,
    targetId: target.id,
    position,
    bornAt: Date.now(),
  }
}

export function pruneFloats(floats: CombatFloat[], now = Date.now(), ttlMs = 1400): CombatFloat[] {
  return floats.filter((entry) => now - entry.bornAt < ttlMs)
}
