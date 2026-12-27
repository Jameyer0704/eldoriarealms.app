import type {
  WorldEncounterRequest,
  WorldRegionHooks,
  WorldRegionSaveState,
} from "@/lib/world2d/regions/types"

let hooks: WorldRegionHooks = {}

/** Codex registers item, save, and combat handlers. WORLD never implements those systems. */
export function registerWorldRegionHooks(next: WorldRegionHooks): void {
  hooks = next
}

export function getWorldRegionHooks(): WorldRegionHooks {
  return hooks
}

export function clearWorldRegionHooks(): void {
  hooks = {}
}

export function requestWorldItemPickup(itemId: string, regionId: string): boolean {
  const handler = hooks.items?.requestPickup
  if (!handler) return false
  handler(itemId, regionId)
  return true
}

export function readWorldRegionSave(): WorldRegionSaveState | null {
  return hooks.save?.readRegionState?.() ?? null
}

export function writeWorldRegionSave(state: WorldRegionSaveState): boolean {
  const writer = hooks.save?.writeRegionState
  if (!writer) return false
  writer(state)
  return true
}

export function requestWorldEncounter(encounter: WorldEncounterRequest): boolean {
  const handler = hooks.combat?.requestEncounter
  if (!handler) return false
  handler(encounter)
  return true
}
