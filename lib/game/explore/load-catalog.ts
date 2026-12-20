import fs from "node:fs"
import path from "node:path"

import {
  exploreShopsFileSchema,
  exploreTemplatesFileSchema,
  type ExploreShopDef,
  type ExploreTemplatesFile,
} from "@/lib/game/explore/schema"

const DEFAULT_EXPLORE_DIR = path.join(process.cwd(), "content/eldoria/explore")

let cachedShops: ExploreShopDef[] | null = null
let cachedTemplates: ExploreTemplatesFile | null = null

export function clearExploreCatalogCache(): void {
  cachedShops = null
  cachedTemplates = null
}

export function loadExploreShops(exploreDir = DEFAULT_EXPLORE_DIR): ExploreShopDef[] {
  if (cachedShops) return cachedShops
  const filePath = path.join(exploreDir, "shops.json")
  if (!fs.existsSync(filePath)) {
    cachedShops = []
    return cachedShops
  }
  const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as unknown
  const parsed = exploreShopsFileSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error(`explore_shops_invalid:${parsed.error.message}`)
  }
  cachedShops = parsed.data.shops
  return cachedShops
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