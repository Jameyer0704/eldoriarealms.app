import { activeEncounter } from "@/lib/game/explore/combat-memory"
import { applyAuthoritativeCombat } from "@/lib/game/combat/authority"
import type {
  AuthoritativeCombatCommand,
  AuthoritativeCombatInput,
  AuthoritativeCombatResult,
} from "@/lib/game/combat/authority"
import { persistCombatEncounter, readRegisteredCombat } from "@/lib/game/combat/persist"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

/** Story turns cannot start while explore combat or a registered Scene Stage encounter is active. */
export function combatIsActive(memory: unknown): boolean {
  return Boolean(activeEncounter(memory) || readRegisteredCombat(memory))
}

export function assertNoActiveCombat(memory: unknown): void {
  if (combatIsActive(memory)) throw new Error("COMBAT_ACTIVE")
}

export function combatPromptLine(memory: unknown): string {
  const registered = readRegisteredCombat(memory)
  if (registered) {
    const foes = registered.fighters
      .filter((fighter) => fighter.team === "enemy")
      .map((fighter) => `${fighter.name} HP ${fighter.hp}/${fighter.maxHp}`)
      .join(", ")
    return `Combat: active. ${foes || "Foes present."}`
  }
  const encounter = activeEncounter(memory)
  if (!encounter) return "Combat: none."
  const foes = encounter.fighters
    .filter((fighter) => fighter.team === "enemy")
    .map((fighter) => `${fighter.name} HP ${fighter.hp}/${fighter.maxHp}`)
    .join(", ")
  return `Combat: active. ${foes || "Foes present."}`
}

/** Server-only combat command. Client encounter snapshots never start or settle a fight. */
export function resolveAuthoritativeCombatTurn(
  input: AuthoritativeCombatInput,
): AuthoritativeCombatResult {
  return applyAuthoritativeCombat(input)
}

export function clearFinishedRegisteredCombat(
  memory: Record<string, unknown>,
): Record<string, unknown> {
  if (!isRecord(memory)) return memory
  return persistCombatEncounter(memory, readRegisteredCombat(memory))
}

export type { AuthoritativeCombatCommand, AuthoritativeCombatInput, AuthoritativeCombatResult }
