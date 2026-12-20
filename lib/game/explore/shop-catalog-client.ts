import shopsBundle from "../../../content/explore/shops.json"

import {
  MOCK_EXPLORE_MERCHANTS,
  merchantsForCatalog,
  merchantForShopId,
  parseShopCatalogFile,
  shopCatalogById,
  type ShopCatalogFile,
} from "@/lib/game/explore/shop-catalog-core"

let cached: ShopCatalogFile | null = null

export function getExploreShopCatalogClient(): ShopCatalogFile {
  if (cached) return cached
  try {
    cached = parseShopCatalogFile(shopsBundle)
  } catch {
    cached = { schema: 1, shops: [], merchants: MOCK_EXPLORE_MERCHANTS }
  }
  return cached
}

export function merchantForShopClient(shopId: string) {
  return merchantForShopId(merchantsForCatalog(getExploreShopCatalogClient()), shopId)
}

export { shopCatalogById, merchantsForCatalog }