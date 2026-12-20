import { catalogItemById } from "@/lib/game/items/catalog"
import type { TimeOfDay } from "@/lib/game/world-clock"
import { normalizeExploreItemId } from "@/lib/game/explore/explore-item-ids"
import {
  exploreBuyPriceGp,
  exploreSellPriceGp,
  isShopOpenNow,
  nextOpenTimeLabel,
  WANTED_TRADE_BLOCKED_LEVEL,
} from "@/lib/game/explore/shop-pricing"
import type { ShopDef, ShopSessionState } from "@/lib/game/explore/shop-types"
import {
  decrementShopStock,
  restockShopSessionState,
  shopStockAvailable,
} from "@/lib/game/explore/shop-state"
import type { ExploreEngineEffect } from "@/lib/game/explore/effects"

export type ShopTradeRefusal = { reason: string; code: string }

export interface ShopBuyInput {
  shop: ShopDef
  shopState: ShopSessionState
  catalogItemId: string
  quantity?: number
  goldGp: number
  time: TimeOfDay
  wantedLevel?: number
  factionRep?: number
  gameDay: number
}

export interface ShopBuyResult {
  ok: true
  effects: ExploreEngineEffect[]
  shopState: ShopSessionState
  narrationHint: string
}

export type ShopBuyOutcome = ShopBuyResult | { ok: false; refusal: ShopTradeRefusal }

export function attemptShopBuy(input: ShopBuyInput): ShopBuyOutcome {
  const qty = input.quantity ?? 1
  const catalogItemId = normalizeExploreItemId(input.catalogItemId)
  const item = catalogItemById(catalogItemId)

  if (!item) {
    return { ok: false, refusal: { code: "unknown_item", reason: "That is not for sale." } }
  }

  if ((input.wantedLevel ?? 0) >= WANTED_TRADE_BLOCKED_LEVEL) {
    return {
      ok: false,
      refusal: {
        code: "wanted",
        reason: "The merchant won't deal with you while the guard is watching.",
      },
    }
  }

  if (!isShopOpenNow(input.shop, input.time)) {
    return {
      ok: false,
      refusal: {
        code: "closed",
        reason: `The shop is closed until ${nextOpenTimeLabel(input.shop, input.time)}.`,
      },
    }
  }

  const state = restockShopSessionState(input.shopState, input.shop, input.gameDay)
  const avail = shopStockAvailable(state, input.shop, catalogItemId)
  if (avail === null) {
    return { ok: false, refusal: { code: "not_in_stock", reason: "That is not for sale." } }
  }
  if (avail !== "unlimited" && avail < qty) {
    return { ok: false, refusal: { code: "sold_out", reason: "Sold out for now" } }
  }

  const unitPrice = exploreBuyPriceGp(catalogItemId, input.shop, { factionRep: input.factionRep })
  if (unitPrice === null) {
    return { ok: false, refusal: { code: "not_for_sale", reason: "That is not for sale." } }
  }

  const total = unitPrice * qty
  if (input.goldGp < total) {
    return {
      ok: false,
      refusal: { code: "insufficient_gold", reason: "You don't have enough gold." },
    }
  }

  const nextState = decrementShopStock(state, input.shop, catalogItemId, qty)
  if (!nextState) {
    return { ok: false, refusal: { code: "sold_out", reason: "Sold out for now" } }
  }

  const effects: ExploreEngineEffect[] = [
    { type: "gold", delta: -total },
    { type: "grant_item", itemId: catalogItemId, qty },
  ]

  return {
    ok: true,
    effects,
    shopState: nextState,
    narrationHint: `${item.name} is yours.`,
  }
}

export interface ShopSellInput {
  shop: ShopDef
  catalogItemId: string
  quantity?: number
  inventoryQty: number
  time: TimeOfDay
  wantedLevel?: number
  questRequired?: { questTitle: string }
  confirmQuestSell?: boolean
}

export interface ShopSellResult {
  ok: true
  effects: ExploreEngineEffect[]
  narrationHint: string
}

export type ShopSellOutcome =
  | ShopSellResult
  | { ok: false; refusal: ShopTradeRefusal }
  | { ok: false; needsConfirmation: { questTitle: string; reason: string } }

export function attemptShopSell(input: ShopSellInput): ShopSellOutcome {
  const catalogItemId = normalizeExploreItemId(input.catalogItemId)
  const qty = input.quantity ?? 1
  const item = catalogItemById(catalogItemId)

  if (!item) {
    return { ok: false, refusal: { code: "unknown_item", reason: "This can't be sold." } }
  }

  if ((input.wantedLevel ?? 0) >= WANTED_TRADE_BLOCKED_LEVEL) {
    return {
      ok: false,
      refusal: {
        code: "wanted",
        reason: "The merchant won't deal with you while the guard is watching.",
      },
    }
  }

  if (!isShopOpenNow(input.shop, input.time)) {
    return {
      ok: false,
      refusal: {
        code: "closed",
        reason: `The shop is closed until ${nextOpenTimeLabel(input.shop, input.time)}.`,
      },
    }
  }

  const unitPrice = exploreSellPriceGp(catalogItemId, input.shop)
  if (unitPrice === null) {
    return { ok: false, refusal: { code: "unsellable", reason: "This can't be sold." } }
  }

  if (input.inventoryQty < qty) {
    return { ok: false, refusal: { code: "not_carried", reason: "Nothing to sell" } }
  }

  if (input.questRequired && !input.confirmQuestSell) {
    return {
      ok: false,
      needsConfirmation: {
        questTitle: input.questRequired.questTitle,
        reason: `This is needed for ${input.questRequired.questTitle}. Sell it anyway?`,
      },
    }
  }

  const total = unitPrice * qty
  const effects: ExploreEngineEffect[] = [
    { type: "remove_item", itemId: catalogItemId, qty },
    { type: "gold", delta: total },
  ]

  return {
    ok: true,
    effects,
    narrationHint: `Sold ${item.name} for ${total} gold.`,
  }
}