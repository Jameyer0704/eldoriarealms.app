import { catalogItemById } from "@/lib/game/items/catalog"
import { isUnsellableRarity, RARITY_BANDS } from "@/lib/game/items/rarity"
import type { CatalogItem, ItemRarity } from "@/lib/game/items/types"

export function listPriceGp(item: CatalogItem): number | null {
  if (item.valueGp === null || isUnsellableRarity(item.rarity)) return null
  return item.valueGp
}

/** Mid-band price with optional jitter for merchants (deterministic from seed). */
export function shopPriceGp(
  itemId: string,
  options?: { charm?: number; sell?: boolean },
): number | null {
  const item = catalogItemById(itemId)
  if (!item) return null
  const list = listPriceGp(item)
  if (list === null) return null
  const charm = Math.max(0, Math.min(5, options?.charm ?? 0))
  const band = RARITY_BANDS[item.rarity]
  const mid = Math.round((band.minGp + band.maxGp) / 2)
  let price = item.valueGp ?? mid
  if (options?.sell) {
    price = Math.max(band.minGp, Math.floor(price * 0.4))
  } else {
    price = Math.max(band.minGp, price - charm * 2)
  }
  return price
}

export function buyPriceWithinBand(rarity: ItemRarity, rollPercent: number): number {
  const band = RARITY_BANDS[rarity]
  const t = Math.max(0, Math.min(1, rollPercent))
  return Math.round(band.minGp + t * (band.maxGp - band.minGp))
}