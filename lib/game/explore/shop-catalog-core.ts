import { catalogItemById } from "@/lib/game/items/catalog"
import { normalizeExploreItemId } from "@/lib/game/explore/explore-item-ids"
import {
  shopCatalogFileSchema,
  type ExploreMerchant,
  type ShopCatalogFile,
  type ShopDef,
} from "@/lib/game/explore/shop-types"

export const MOCK_EXPLORE_MERCHANTS: ExploreMerchant[] = [
  {
    id: "mock-harbor-rope-seller",
    name: "Tobin Hale",
    role: "rope-seller",
    shop_ids: ["shop-harbor-rope"],
  },
]

export type { ShopCatalogFile, ShopDef, ExploreMerchant }

export interface ShopCatalogIntegrityIssue {
  shopId: string
  message: string
}

export function parseShopCatalogFile(raw: unknown): ShopCatalogFile {
  return shopCatalogFileSchema.parse(raw)
}

export function shopCatalogById(catalog: ShopCatalogFile): Map<string, ShopDef> {
  return new Map(catalog.shops.map((shop) => [shop.id, shop]))
}

export function merchantsForCatalog(catalog: ShopCatalogFile): ExploreMerchant[] {
  if (catalog.merchants?.length) return catalog.merchants
  return MOCK_EXPLORE_MERCHANTS
}

export function merchantForShopId(merchants: ExploreMerchant[], shopId: string): ExploreMerchant | undefined {
  return merchants.find((m) => m.shop_ids.includes(shopId))
}

export function validateShopCatalogIntegrity(catalog: ShopCatalogFile): ShopCatalogIntegrityIssue[] {
  const issues: ShopCatalogIntegrityIssue[] = []
  const seen = new Set<string>()

  for (const shop of catalog.shops) {
    if (seen.has(shop.id)) {
      issues.push({ shopId: shop.id, message: "Duplicate shop id" })
    }
    seen.add(shop.id)

    for (const line of shop.stock) {
      const catalogId = normalizeExploreItemId(line.itemId)
      if (!catalogItemById(catalogId)) {
        issues.push({
          shopId: shop.id,
          message: `Unknown catalog item ${line.itemId} (${catalogId})`,
        })
      }
    }

    if (shop.sellMultiplier <= 0 || shop.sellMultiplier > 1) {
      issues.push({ shopId: shop.id, message: "sellMultiplier should be in (0, 1]" })
    }
  }

  return issues
}