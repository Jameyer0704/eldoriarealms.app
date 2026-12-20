import fs from "node:fs"
import path from "node:path"

import { catalogItemById } from "@/lib/game/items/catalog"
import { normalizeExploreItemId } from "@/lib/game/explore/explore-item-ids"
import {
  shopCatalogFileSchema,
  type ShopCatalogFile,
  type ShopDef,
} from "@/lib/game/explore/shop-types"

export const DEFAULT_SHOPS_JSON_PATH = path.join(process.cwd(), "content/explore/shops.json")

export interface ShopCatalogIntegrityIssue {
  shopId: string
  message: string
}

export function parseShopCatalogFile(raw: unknown): ShopCatalogFile {
  return shopCatalogFileSchema.parse(raw)
}

export function loadShopCatalogFromFile(filePath = DEFAULT_SHOPS_JSON_PATH): ShopCatalogFile {
  const text = fs.readFileSync(filePath, "utf8")
  return parseShopCatalogFile(JSON.parse(text))
}

export function shopCatalogById(catalog: ShopCatalogFile): Map<string, ShopDef> {
  return new Map(catalog.shops.map((shop) => [shop.id, shop]))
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