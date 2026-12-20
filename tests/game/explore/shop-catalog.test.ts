import path from "node:path"

import { describe, expect, it } from "vitest"

import {
  loadShopCatalogFromFile,
  shopCatalogById,
  validateShopCatalogIntegrity,
} from "@/lib/game/explore/shop-catalog"

const FIXTURE = path.join(process.cwd(), "tests/fixtures/explore/shops.json")

describe("explore shop catalog", () => {
  it("loads 12 shops; Harbor stock matches the items catalog", () => {
    const catalog = loadShopCatalogFromFile(FIXTURE)
    expect(catalog.schema).toBe(1)
    expect(catalog.shops).toHaveLength(12)
    const harborIssues = validateShopCatalogIntegrity({
      schema: 1,
      shops: catalog.shops.filter((s) => s.id.startsWith("shop-harbor") || s.id.startsWith("shop-salt")),
    })
    expect(harborIssues).toEqual([])
    const byId = shopCatalogById(catalog)
    expect(byId.get("shop-harbor-rope")?.locationId).toBe("loc-harbor-docks")
  })

  it("reads production path when present", () => {
    const catalog = loadShopCatalogFromFile()
    expect(catalog.shops.length).toBeGreaterThanOrEqual(12)
  })
})