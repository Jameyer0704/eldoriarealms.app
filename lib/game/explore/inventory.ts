import { catalogItemById } from "@/lib/game/items/catalog"
import { addToStacks } from "@/lib/game/items/inventory"
import type { InventoryStackRow } from "@/lib/game/items/types"
import {
  filterHotspotsForView,
  type ConditionContext,
} from "@/lib/game/explore/conditions"
import { normalizeExploreItemId } from "@/lib/game/explore/explore-item-ids"
import { resolveHotspotByTarget, resolveLootHotspot } from "@/lib/game/explore/loot"
import type { ExplorePersistedState } from "@/lib/game/explore/parse-state"
import type { PlayerAction, ExploreScene } from "@/lib/game/explore/schema"
import type { ShopDef, ShopSessionState } from "@/lib/game/explore/shop-types"
import { attemptShopBuy, attemptShopSell } from "@/lib/game/explore/shop"
import type { ExploreEngineEffect } from "@/lib/game/explore/effects"
import { parseShopSessionState, serializeShopSessionState } from "@/lib/game/explore/shop-state"
import type { TimeOfDay } from "@/lib/game/world-clock"

export type { ExploreEngineEffect } from "@/lib/game/explore/effects"

export interface ExploreInventorySnapshot {
  goldGp: number
  stacks: InventoryStackRow[]
}

export interface ExploreActionResult {
  actionId: string
  applied: ExploreEngineEffect[]
  narrationHint: string
  refused?: { reason: string; code?: string }
  needsConfirmation?: { kind: "quest_sell"; reason: string; questTitle: string }
  inventory: ExploreInventorySnapshot
  explore: ExplorePersistedState
}

export interface ExploreResolveContext {
  scene: ExploreScene
  action: PlayerAction
  explore: ExplorePersistedState
  inventory: ExploreInventorySnapshot
  condition: ConditionContext
  shopsById: Map<string, ShopDef>
  time: TimeOfDay
  gameDay: number
  wantedLevel?: number
  factionRep?: number
  activeQuestItems?: Record<string, { questTitle: string }>
  confirmQuestSell?: boolean
}

function inventoryQty(stacks: InventoryStackRow[], catalogItemId: string): number {
  const row = stacks.find((s) => s.itemId === catalogItemId)
  return row?.quantity ?? 0
}

function removeFromStacks(
  stacks: InventoryStackRow[],
  itemId: string,
  quantity: number,
): InventoryStackRow[] {
  const out = stacks.map((s) => ({ ...s }))
  const row = out.find((s) => s.itemId === itemId)
  if (!row || row.quantity < quantity) return stacks
  row.quantity -= quantity
  return out.filter((s) => s.quantity > 0)
}

export function applyExploreEngineEffects(
  inventory: ExploreInventorySnapshot,
  effects: readonly ExploreEngineEffect[],
): ExploreInventorySnapshot {
  let goldGp = inventory.goldGp
  let stacks = inventory.stacks
  for (const effect of effects) {
    if (effect.type === "gold") {
      goldGp = Math.max(0, goldGp + effect.delta)
    } else if (effect.type === "grant_item") {
      const id = normalizeExploreItemId(effect.itemId)
      if (catalogItemById(id)) {
        stacks = addToStacks(stacks, id, effect.qty)
      }
    } else if (effect.type === "remove_item") {
      const id = normalizeExploreItemId(effect.itemId)
      stacks = removeFromStacks(stacks, id, effect.qty)
    }
  }
  return { goldGp, stacks }
}

function shopIdForHotspot(hotspot: { type: string; refId?: string }): string | null {
  if (hotspot.type !== "shop" || !hotspot.refId) return null
  return hotspot.refId
}

function getShopSession(
  explore: ExplorePersistedState,
  shop: ShopDef,
  gameDay: number,
): ShopSessionState {
  return parseShopSessionState(explore.shops[shop.id], shop, gameDay)
}

function mergeShopState(
  explore: ExplorePersistedState,
  shopId: string,
  state: ShopSessionState,
): ExplorePersistedState {
  return {
    ...explore,
    shops: {
      ...explore.shops,
      [shopId]: serializeShopSessionState(state),
    },
  }
}

function markLootTaken(explore: ExplorePersistedState, hotspotId: string): ExplorePersistedState {
  if (explore.takenLoot.includes(hotspotId)) return explore
  return { ...explore, takenLoot: [...explore.takenLoot, hotspotId] }
}

export function resolveExploreInventoryAction(ctx: ExploreResolveContext): ExploreActionResult {
  const { action, scene, explore, inventory, condition, shopsById } = ctx
  const base: ExploreActionResult = {
    actionId: action.id,
    applied: [],
    narrationHint: "",
    inventory,
    explore,
  }

  if (!action.target?.id) {
    return {
      ...base,
      refused: { reason: "No target for that action.", code: "no_target" },
    }
  }

  const visible = filterHotspotsForView(scene, condition)
  const hotspot =
    visible.find((h) => h.id === action.target!.id) ??
    resolveHotspotByTarget(scene, action.target.kind, action.target.id)

  if (!hotspot || !visible.some((h) => h.id === hotspot.id)) {
    return {
      ...base,
      refused: { reason: "You cannot reach that from here.", code: "invalid_target" },
    }
  }

  if (action.verb === "pick_up" || action.verb === "open") {
    const loot = resolveLootHotspot({
      scene,
      hotspot,
      takenLoot: explore.takenLoot,
      ctx: condition,
    })
    if (!loot.ok) {
      return { ...base, refused: { reason: loot.refusal.reason, code: loot.refusal.code } }
    }
    let nextExplore = explore
    if (loot.takenLootHotspotId) {
      nextExplore = markLootTaken(explore, loot.takenLootHotspotId)
    }
    const nextInventory = applyExploreEngineEffects(inventory, loot.effects)
    return {
      ...base,
      applied: loot.effects,
      narrationHint: loot.narrationHint,
      inventory: nextInventory,
      explore: nextExplore,
    }
  }

  if (action.verb === "buy" || action.verb === "sell") {
    const shopId = shopIdForHotspot(hotspot) ?? (action.target.kind === "shop" ? action.target.id : null)
    if (!shopId) {
      return { ...base, refused: { reason: "There is no merchant here.", code: "no_shop" } }
    }
    const shop = shopsById.get(shopId)
    if (!shop) {
      return { ...base, refused: { reason: "There is no merchant here.", code: "unknown_shop" } }
    }

    const itemRaw = action.itemId
    if (!itemRaw) {
      return { ...base, refused: { reason: "Choose something to trade.", code: "no_item" } }
    }
    const catalogItemId = normalizeExploreItemId(itemRaw)

    if (action.verb === "buy") {
      const shopState = getShopSession(explore, shop, ctx.gameDay)
      const outcome = attemptShopBuy({
        shop,
        shopState,
        catalogItemId,
        goldGp: inventory.goldGp,
        time: ctx.time,
        wantedLevel: ctx.wantedLevel,
        factionRep: ctx.factionRep,
        gameDay: ctx.gameDay,
      })
      if (!outcome.ok) {
        return {
          ...base,
          refused: { reason: outcome.refusal.reason, code: outcome.refusal.code },
        }
      }
      const nextInventory = applyExploreEngineEffects(inventory, outcome.effects)
      const nextExplore = mergeShopState(explore, shop.id, outcome.shopState)
      return {
        ...base,
        applied: outcome.effects,
        narrationHint: outcome.narrationHint,
        inventory: nextInventory,
        explore: nextExplore,
      }
    }

    const questRequired = ctx.activeQuestItems?.[catalogItemId]
    const sellOutcome = attemptShopSell({
      shop,
      catalogItemId,
      inventoryQty: inventoryQty(inventory.stacks, catalogItemId),
      time: ctx.time,
      wantedLevel: ctx.wantedLevel,
      questRequired,
      confirmQuestSell: ctx.confirmQuestSell,
    })
    if (!sellOutcome.ok) {
      if ("needsConfirmation" in sellOutcome && sellOutcome.needsConfirmation) {
        return {
          ...base,
          needsConfirmation: {
            kind: "quest_sell",
            reason: sellOutcome.needsConfirmation.reason,
            questTitle: sellOutcome.needsConfirmation.questTitle,
          },
          refused: {
            reason: sellOutcome.needsConfirmation.reason,
            code: "quest_confirm",
          },
        }
      }
      const refusal = "refusal" in sellOutcome ? sellOutcome.refusal : { reason: "This can't be sold.", code: "unsellable" }
      return { ...base, refused: refusal }
    }

    const nextInventory = applyExploreEngineEffects(inventory, sellOutcome.effects)
    return {
      ...base,
      applied: sellOutcome.effects,
      narrationHint: sellOutcome.narrationHint,
      inventory: nextInventory,
    }
  }

  return {
    ...base,
    refused: { reason: "That action is not handled here yet.", code: "unsupported_verb" },
  }
}