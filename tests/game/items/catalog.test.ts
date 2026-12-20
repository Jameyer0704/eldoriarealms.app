import { describe, expect, it } from "vitest"
import {
  ITEM_CATALOG,
  allCatalogItemIds,
  catalogItemById,
  validateCatalogIntegrity,
} from "@/lib/game/items/catalog"
import { isGiftCatalogItem, isMoonpetalItem } from "@/lib/game/items/tags"

describe("item catalog integrity", () => {
  it("has unique ids and passes validateCatalogIntegrity", () => {
    expect(allCatalogItemIds().length).toBe(ITEM_CATALOG.length)
    expect(validateCatalogIntegrity()).toEqual([])
  })

  it("indexes harbor starters and moonpetal legendary", () => {
    const moon = catalogItemById("i_moonpetal_night_bloom")
    expect(moon).toBeDefined()
    expect(isMoonpetalItem(moon!)).toBe(true)
    expect(isGiftCatalogItem(moon!)).toBe(true)
    expect(catalogItemById("i_pear_blossom_comb")?.contentTags).toContain("pear_blossom")
  })
})