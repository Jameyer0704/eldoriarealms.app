import { catalogItemById } from "@/lib/game/items/catalog"
import { isUnsellableRarity, RARITY_BANDS } from "@/lib/game/items/rarity"
import type { CatalogItem } from "@/lib/game/items/types"
import type { ShopDef } from "@/lib/game/explore/shop-types"

export const WANTED_TRADE_BLOCKED_LEVEL = 2
export const FACTION_DISCOUNT_REP = 3
export const FACTION_DISCOUNT_MULTIPLIER = 0.9

export function listValueGpForTrade(item: CatalogItem): number | null {
  if (item.valueGp !== null) return item.valueGp
  if (isUnsellableRarity(item.rarity)) return null
  const band = RARITY_BANDS[item.rarity]
  return Math.round((band.minGp + band.maxGp) / 2)
}

export function exploreBuyPriceGp(
  catalogItemId: string,
  shop: ShopDef,
  options?: { factionRep?: number },
): number | null {
  const item = catalogItemById(catalogItemId)
  if (!item) return null
  const base = listValueGpForTrade(item)
  if (base === null) return null
  let price = Math.max(1, Math.round(base * shop.buyMultiplier))
  const rep = options?.factionRep ?? 0
  if (rep >= FACTION_DISCOUNT_REP) {
    price = Math.max(1, Math.round(price * FACTION_DISCOUNT_MULTIPLIER))
  }
  return price
}

export function exploreSellPriceGp(catalogItemId: string, shop: ShopDef): number | null {
  const item = catalogItemById(catalogItemId)
  if (!item || isUnsellableRarity(item.rarity)) return null
  const base = listValueGpForTrade(item)
  if (base === null) return null
  return Math.max(1, Math.round(base * shop.sellMultiplier))
}

export function isShopOpenNow(shop: ShopDef, time: string): boolean {
  return shop.openTimes.includes(time as ShopDef["openTimes"][number])
}

export function nextOpenTimeLabel(shop: ShopDef, time: string): string {
  const order = ["dawn", "morning", "afternoon", "dusk", "night"] as const
  const idx = order.indexOf(time as (typeof order)[number])
  for (let i = 1; i <= order.length; i++) {
    const bucket = order[(idx + i) % order.length]
    if (shop.openTimes.includes(bucket)) return bucket
  }
  return shop.openTimes[0] ?? "morning"
}