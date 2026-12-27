/**
 * Interfaces for Codex items / save / combat streams.
 * ENG-B exposes the hooks only. Implementations stay in those streams.
 */

export type World2dItemsHook = {
  openInventory?: () => void
  useItem?: (itemId: string) => void
  nearestLootId?: () => string | null
}

export type World2dSaveHook = {
  requestSave?: () => void
  lastSavedTile?: () => { regionId: string; tileX: number; tileY: number } | null
}

export type World2dCombatHook = {
  startCombat?: (encounterId: string) => void
  isCombatActive?: () => boolean
}

export type World2dGameplayHooks = {
  items: World2dItemsHook
  save: World2dSaveHook
  combat: World2dCombatHook
}

export function createWorld2dGameplayHooks(
  partial?: Partial<World2dGameplayHooks>,
): World2dGameplayHooks {
  return {
    items: partial?.items ?? {},
    save: partial?.save ?? {},
    combat: partial?.combat ?? {},
  }
}
