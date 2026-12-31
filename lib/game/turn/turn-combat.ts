import { activeEncounter } from "@/lib/game/explore/combat-memory"

/** Story turns cannot start while a registered explore encounter is active. */
export function combatIsActive(memory: unknown): boolean {
  return Boolean(activeEncounter(memory))
}

export function assertNoActiveCombat(memory: unknown): void {
  if (combatIsActive(memory)) throw new Error("COMBAT_ACTIVE")
}

export function combatPromptLine(memory: unknown): string {
  const encounter = activeEncounter(memory)
  if (!encounter) return "Combat: none."
  const foes = encounter.fighters
    .filter((fighter) => fighter.team === "enemy")
    .map((fighter) => `${fighter.name} HP ${fighter.hp}/${fighter.maxHp}`)
    .join(", ")
  return `Combat: active. ${foes || "Foes present."}`
}
