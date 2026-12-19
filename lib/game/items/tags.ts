import type { CatalogContentTag, CatalogItem } from "@/lib/game/items/types"

export const GIFT_ITEM_TAG: CatalogContentTag = "gift_item"
export const MOONPETAL_TAG: CatalogContentTag = "moonpetal"

export function hasContentTag(item: CatalogItem, tag: CatalogContentTag): boolean {
  return item.contentTags.includes(tag)
}

export function isMoonpetalItem(item: CatalogItem): boolean {
  return hasContentTag(item, MOONPETAL_TAG)
}

export function isGiftCatalogItem(item: CatalogItem): boolean {
  return item.giftable || hasContentTag(item, GIFT_ITEM_TAG)
}

export function giftNpcIdsFor(item: CatalogItem): string[] {
  return item.giftNpcIds ?? []
}

/** Normalize roster ids (ysra-venn → ysra_venn) for engine comparison. */
export function normalizeNpcId(id: string): string {
  return id.trim().replace(/-/g, "_")
}