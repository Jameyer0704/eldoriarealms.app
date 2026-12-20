import fs from "node:fs"
import path from "node:path"

import {
  exploreShopsFileSchema,
  exploreTemplatesFileSchema,
  type ExploreShopDef,
  type ExploreShopMerchant,
  type ExploreTemplatesFile,
} from "@/lib/game/explore/schema"

const DEFAULT_EXPLORE_DIR = path.join(process.cwd(), "content/eldoria/explore")

let cachedShops: ExploreShopDef[] | null = null
let cachedMerchants: ExploreShopMerchant[] | null = null
let cachedTemplates: ExploreTemplatesFile | null = null

export function clearExploreCatalogCache(): void {
  cachedShops = null
  cachedMerchants = null
  cachedTemplates = null
}

function loadExploreShopsFile(exploreDir = DEFAULT_EXPLORE_DIR) {
  const filePath = path.join(exploreDir, "shops.json")
  if (!fs.existsSync(filePath)) {
    return { shops: [] as ExploreShopDef[], merchants: [] as ExploreShopMerchant[] }
  }
  const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as unknown
  const parsed = exploreShopsFileSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error(`explore_shops_invalid:${parsed.error.message}`)
  }
  return {
    shops: parsed.data.shops,
    merchants: parsed.data.merchants ?? [],
  }
}

export function loadExploreShops(exploreDir = DEFAULT_EXPLORE_DIR): ExploreShopDef[] {
  if (cachedShops) return cachedShops
  const file = loadExploreShopsFile(exploreDir)
  cachedShops = file.shops
  cachedMerchants = file.merchants
  return cachedShops
}

export function loadExploreMerchants(exploreDir = DEFAULT_EXPLORE_DIR): ExploreShopMerchant[] {
  if (cachedMerchants) return cachedMerchants
  loadExploreShops(exploreDir)
  return cachedMerchants ?? []
}

export function loadExploreTemplates(exploreDir = DEFAULT_EXPLORE_DIR): ExploreTemplatesFile {
  if (cachedTemplates) return cachedTemplates
  const filePath = path.join(exploreDir, "templates.json")
  if (!fs.existsSync(filePath)) {
    throw new Error("explore_templates_missing")
  }
  const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as unknown
  const parsed = exploreTemplatesFileSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error(`explore_templates_invalid:${parsed.error.message}`)
  }
  cachedTemplates = parsed.data
  return cachedTemplates
}