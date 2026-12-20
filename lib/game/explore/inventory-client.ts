import type { ActionResult, EngineEffect } from "@/lib/game/explore/action-types"
import type { ExploreEngineEffect } from "@/lib/game/explore/effects"
import type { InventoryStackRow } from "@/lib/game/items/types"
import { applyExploreEngineEffects, type ExploreInventorySnapshot } from "@/lib/game/explore/inventory"

function inventoryEffects(applied: EngineEffect[]): ExploreEngineEffect[] {
  const out: ExploreEngineEffect[] = []
  for (const effect of applied) {
    if (effect.type === "grant_item" || effect.type === "remove_item" || effect.type === "gold") {
      out.push(effect)
    }
  }
  return out
}

export const DEFAULT_EXPLORE_DEV_GOLD = 40

export function emptyExploreInventory(goldGp = DEFAULT_EXPLORE_DEV_GOLD): ExploreInventorySnapshot {
  return { goldGp, stacks: [] }
}

export function applyExploreActionEconomy(
  inventory: ExploreInventorySnapshot,
  takenLoot: string[],
  shops: Record<string, unknown>,
  result: ActionResult,
): {
  inventory: ExploreInventorySnapshot
  takenLoot: string[]
  shops: Record<string, unknown>
} {
  let nextInventory = inventory
  if (result.inventoryState) {
    nextInventory = result.inventoryState
  } else if (result.applied.length) {
    nextInventory = applyExploreEngineEffects(inventory, inventoryEffects(result.applied))
  }

  let nextTaken = takenLoot
  for (const effect of result.applied) {
    if (effect.type === "mark_loot_taken" && !nextTaken.includes(effect.hotspotId)) {
      nextTaken = [...nextTaken, effect.hotspotId]
    }
  }

  const nextShops = result.exploreEconomyState?.shops ?? shops

  if (result.exploreEconomyState?.takenLoot) {
    nextTaken = result.exploreEconomyState.takenLoot
  }

  return { inventory: nextInventory, takenLoot: nextTaken, shops: nextShops }
}

export function stacksForRequest(stacks: InventoryStackRow[]): InventoryStackRow[] {
  return stacks.map((s) => ({ itemId: s.itemId, quantity: s.quantity }))
}