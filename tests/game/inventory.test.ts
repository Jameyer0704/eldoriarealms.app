import { describe, expect, it } from "vitest"
import { effectiveArmorClass } from "@/lib/game/inventory"
import type { InventoryItem } from "@/lib/types"

function makeItem(overrides: Partial<InventoryItem>): InventoryItem {
  return {
    id: "test-id",
    player_id: "player-id",
    item_name: "Test Item",
    item_type: "armor",
    description: "",
    quantity: 1,
    damage: null,
    armor_bonus: 0,
    is_equipped: false,
    value_gp: 0,
    weight_lb: 0,
    slot: null,
    rarity: null,
    damage_type: null,
    properties: null,
    created_at: new Date().toISOString(),
    ...overrides,
  }
}

describe("effectiveArmorClass", () => {
  it("returns base AC when there are no items", () => {
    expect(effectiveArmorClass(10, [])).toBe(10)
  })

  it("adds the armor_bonus of a single equipped armor item", () => {
    const chainmail = makeItem({ item_name: "Chainmail", armor_bonus: 2, is_equipped: true })
    expect(effectiveArmorClass(12, [chainmail])).toBe(14)
  })

  it("sums bonuses from multiple equipped items", () => {
    const shield = makeItem({ item_name: "Shield", armor_bonus: 2, is_equipped: true })
    const ring = makeItem({ item_name: "Ring of Protection", armor_bonus: 1, is_equipped: true })
    expect(effectiveArmorClass(10, [shield, ring])).toBe(13)
  })

  it("ignores items that are not equipped even if they have an armor_bonus", () => {
    const unequipped = makeItem({ item_name: "Plate Armor", armor_bonus: 5, is_equipped: false })
    const equipped = makeItem({ item_name: "Buckler", armor_bonus: 1, is_equipped: true })
    // Only the equipped buckler (+1) should count
    expect(effectiveArmorClass(10, [unequipped, equipped])).toBe(11)
  })
})
