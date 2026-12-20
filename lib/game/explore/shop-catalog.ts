import fs from "node:fs"
import path from "node:path"

import shopsBundle from "../../../content/explore/shops.json"

import {
  parseShopCatalogFile,
  type ShopCatalogFile,
} from "@/lib/game/explore/shop-catalog-core"

export const DEFAULT_SHOPS_JSON_PATH = path.join(process.cwd(), "content/explore/shops.json")

export {
  MOCK_EXPLORE_MERCHANTS,
  merchantsForCatalog,
  merchantForShopId,
  parseShopCatalogFile,
  shopCatalogById,
  validateShopCatalogIntegrity,
  type ShopCatalogIntegrityIssue,
} from "@/lib/game/explore/shop-catalog-core"

let cachedServerCatalog: ShopCatalogFile | null = null

export function loadShopCatalogFromFile(filePath = DEFAULT_SHOPS_JSON_PATH): ShopCatalogFile {
  const text = fs.readFileSync(filePath, "utf8")
  return parseShopCatalogFile(JSON.parse(text))
}

/** Server resolver catalog (fs with JSON bundle fallback). */
export function getExploreShopCatalog(): ShopCatalogFile {
  if (cachedServerCatalog) return cachedServerCatalog
  if (typeof window === "undefined") {
    try {
      cachedServerCatalog = loadShopCatalogFromFile()
      return cachedServerCatalog
    } catch {
      /* use bundle */
    }
  }
  cachedServerCatalog = parseShopCatalogFile(shopsBundle)
  return cachedServerCatalog
}