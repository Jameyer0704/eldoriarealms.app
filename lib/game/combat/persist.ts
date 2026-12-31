import type { CombatEncounter } from "@/lib/game/combat/types"

export const COMBAT_MEMORY_KEY = "combat"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isRegisteredEncounter(value: unknown): value is CombatEncounter {
  if (!isRecord(value)) return false
  return (
    value.registered === true &&
    typeof value.id === "string" &&
    typeof value.ownerPlayerId === "string" &&
    value.ownerPlayerId.length > 0 &&
    Array.isArray(value.fighters) &&
    Array.isArray(value.order)
  )
}

export function readRegisteredCombat(memory: unknown): CombatEncounter | null {
  if (!isRecord(memory)) return null
  const raw = memory[COMBAT_MEMORY_KEY]
  if (!isRegisteredEncounter(raw)) return null
  if (raw.status !== "active") return null
  return raw
}

export function registerCombatEncounter(
  memory: Record<string, unknown>,
  encounter: CombatEncounter,
): Record<string, unknown> {
  return persistCombatEncounter(memory, { ...encounter, registered: true })
}

export function persistCombatEncounter(
  memory: Record<string, unknown>,
  encounter: CombatEncounter | null,
): Record<string, unknown> {
  const next = { ...memory }
  if (!encounter || encounter.status !== "active" || encounter.registered !== true) {
    delete next[COMBAT_MEMORY_KEY]
    return next
  }
  next[COMBAT_MEMORY_KEY] = encounter
  return next
}

/** Client snapshots cannot create or replace an encounter the server did not register. */
export function rejectClientCombatPatch(
  memory: unknown,
  clientEncounter: unknown,
): { ok: true } | { ok: false; reason: string } {
  const registered = readRegisteredCombat(memory)
  if (!registered) {
    return { ok: false, reason: "ENCOUNTER_NOT_REGISTERED" }
  }
  if (!isRegisteredEncounter(clientEncounter) || clientEncounter.id !== registered.id) {
    return { ok: false, reason: "ENCOUNTER_NOT_REGISTERED" }
  }
  if (clientEncounter.ownerPlayerId !== registered.ownerPlayerId) {
    return { ok: false, reason: "ENCOUNTER_NOT_REGISTERED" }
  }
  return { ok: true }
}
