import { describe, expect, it } from "vitest"
import { loadAuthoredItems, loadAuthoredQuests } from "@/lib/content/authored"
import { catalogItemById, ITEM_CATALOG, lootTableByRarity } from "@/lib/game/items/catalog"
import { indexAuthoredItems } from "@/lib/game/items/authored"
import { addToStacks } from "@/lib/game/items/inventory"

describe("authored item references", () => {
  it("resolves every reward by its authored and repository IDs without double-registering items", () => {
    const items = loadAuthoredItems()
    const grants = loadAuthoredQuests().flatMap((q) => q.rewards?.item_ids ?? [])
    expect(grants.length).toBeGreaterThan(0)
    const missing = grants.filter((id) => !catalogItemById(id.replaceAll("-", "_")))
    expect(missing).toEqual([])
    for (const id of new Set(grants)) {
      const item = items.find((row) => row.id === id)!
      const entry = catalogItemById(id)
      expect(entry?.id).toBe(item.repo_id)
      expect(catalogItemById(String(item.repo_id))).toBe(entry)
      expect(ITEM_CATALOG.filter((row) => row.id === item.repo_id)).toHaveLength(1)
    }
  })

  it("keeps handcrafted item rules and aliases, without putting new quest items in random loot", () => {
    expect(catalogItemById("i-pear-blossom-comb")?.contentTags).toContain("pear_blossom")
    expect(catalogItemById("i-ll-gallery-fan")?.id).toBe("llerivalen_gallery_fan")
    expect(catalogItemById("i-rv-treaty-page")).toBeDefined()
    expect(Object.values(lootTableByRarity()).flat()).not.toContain("i_rv_treaty_page")
  })
})

describe("synthetic item pack", () => {
  const bell = {
    id: "i-qa-bell",
    repo_id: "qa_practice_bell",
    name: "Practice bell",
    rating: "pg13",
    region_id: "harbor_estuary",
    kind: "gift",
    rarity: "uncommon",
    value_gp: 45,
    giftable: true,
    gift_npc_ids: ["freya-stonehelm"],
    description: "A test bell.",
    lore: "From the guild.",
  }
  it("resolves a new pack's custom repository ID without mutating the shared catalog", () => {
    const pack = indexAuthoredItems([bell])
    expect(pack.byId.get("i-qa-bell")).toMatchObject({
      id: "qa_practice_bell",
      giftNpcIds: ["freya_iron"],
      valueGp: 45,
      kind: "gift",
      lore: "From the guild.",
    })
    expect(pack.byId.get("qa_practice_bell")).toBe(pack.byId.get("i-qa-bell"))
    expect(catalogItemById("qa_practice_bell")).toBeUndefined()
  })

  it("does not alias distinct authored items or expose mature-only items by default", () => {
    expect(() => indexAuthoredItems([bell, { ...bell, id: "i-qa-other" }])).toThrow(/duplicate/i)
    expect(indexAuthoredItems([{ ...bell, rating: "mature" }]).items).toEqual([])
  })

  it("places all fifteen synthetic items in inventory under their canonical IDs", () => {
    const rows = Array.from({ length: 15 }, (_, i) => ({
      ...bell,
      id: "i-qa-bell-" + i,
      repo_id: "qa_bell_" + i,
    }))
    const { byId } = indexAuthoredItems(rows)
    const stacks = rows.reduce<ReturnType<typeof addToStacks>>(
      (bag, row) => addToStacks(bag, row.id, 1, (key) => byId.get(key)),
      [],
    )
    expect(stacks).toEqual(rows.map((row) => ({ itemId: row.repo_id, quantity: 1 })))
  })
})
