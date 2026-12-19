import { describe, expect, it } from "vitest"
import { rollLootItemId, rollRarity } from "@/lib/game/items/loot"
import { shopPriceGp, listPriceGp } from "@/lib/game/items/shop"
import { addToStacks, totalCarriedWeight } from "@/lib/game/items/inventory"
import { catalogItemById } from "@/lib/game/items/catalog"

const rng = { next: () => 0.25 }

describe("loot shop inventory helpers", () => {
  it("rolls harbor loot in region table", () => {
    const rarity = rollRarity(
      { common: 1, uncommon: 0, rare: 0, epic: 0, legendary: 0, boss_drop: 0 },
      rng,
    )
    expect(rarity).toBe("common")
    const id = rollLootItemId(rng, { regionId: "harbor_estuary" })
    expect(id).toBeTruthy()
    expect(catalogItemById(id!)?.regionId).toBe("harbor_estuary")
  })

  it("prices gifts and blocks legendary sales", () => {
    expect(listPriceGp(catalogItemById("i_pear_blossom_comb")!)).toBe(45)
    expect(shopPriceGp("i_moonpetal_night_bloom")).toBeNull()
    expect(shopPriceGp("i_honey_cakes", { charm: 2 })).toBeLessThan(8)
  })

  it("stacks consumables and totals weight", () => {
    let stacks = addToStacks([], "i_honey_cakes", 3)
    stacks = addToStacks(stacks, "i_honey_cakes", 20)
    const row = stacks.find((s) => s.itemId === "i_honey_cakes")
    expect(row?.quantity).toBe(10)
    expect(totalCarriedWeight(stacks)).toBeGreaterThan(0)
  })
})