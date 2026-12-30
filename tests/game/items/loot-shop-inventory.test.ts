import { describe, expect, it } from "vitest"
import { rollBossLootItemId, rollLootItemId, rollRarity } from "@/lib/game/items/loot"
import { shopPriceGp, listPriceGp } from "@/lib/game/items/shop"
import { addToStacks, totalCarriedWeight } from "@/lib/game/items/inventory"
import { catalogItemById, ITEM_CATALOG } from "@/lib/game/items/catalog"

const rng = { next: () => 0.25 }

describe("loot shop inventory helpers", () => {
  it("draws from available regional pools and reserves unique drops for scripted rewards", () => {
    for (const regionId of new Set(ITEM_CATALOG.map((item) => item.regionId))) {
      for (let i = 0; i < 100; i++) {
        const id = rollLootItemId({ next: () => i / 100 }, { regionId, level: 20 })
        const item = catalogItemById(id!)
        expect(item?.regionId).toBe(regionId)
        expect(item?.valueGp).not.toBeNull()
        expect(["legendary", "boss_drop"]).not.toContain(item?.rarity)
      }
    }
    expect(rollLootItemId(rng, { regionId: "missing" })).toBeNull()
    expect(rollLootItemId(rng, { regionId: "silkwood", weights: { epic: 0 } })).toBeNull()
  })

  it("gradually improves ordinary rolls while keeping rare drops scarce for beginners", () => {
    const rares = [1, 10, 20].map((level) => {
      let count = 0
      for (let i = 0; i < 1000; i++) {
        const id = rollLootItemId({ next: () => (i + 0.5) / 1000 }, { level })
        if (["rare", "epic"].includes(catalogItemById(id!)!.rarity)) count++
      }
      return count
    })
    expect(rares[0]).toBeLessThanOrEqual(100)
    expect(rares[1]).toBeGreaterThan(rares[0])
    expect(rares[2]).toBeGreaterThan(rares[1])
    expect(rares[2]).toBeLessThanOrEqual(350)
  })

  it("uses half-open weight intervals and favors signature drops in boss chests", () => {
    const weights = { common: 1, uncommon: 1, rare: 0, epic: 0, legendary: 0, boss_drop: 0 }
    expect(rollRarity(weights, { next: () => 0.5 })).toBe("uncommon")
    const boss = rollBossLootItemId({ next: () => 0.99 }, "frosthold")
    expect(catalogItemById(boss!)?.rarity).toBe("boss_drop")
    expect(rollBossLootItemId(rng, "silvergale")).toBe("i_sg_vault_prism")
    expect(rollLootItemId(rng, { regionId: "harbor-estuary" })).toBeTruthy()
  })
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

it("uses authored healing on catalog loot and preserves anonymous legacy supplies", async () => {
  const { bagEffect } = await import("@/lib/game/bag-effect")
  const item = { item_name: "Gran's Spiced Cider", item_type: "consumable" }
  expect(
    bagEffect({ ...item, properties: { catalogItemId: "i_rv_spiced_draught" } })?.formula,
  ).toBe("2d6+2")
  expect(
    bagEffect({ ...item, properties: { catalogItemId: "i_am_war_draught" } })?.formula,
  ).toBeFalsy()
  expect(bagEffect(item)?.formula).toBe("2d4+1")
})
