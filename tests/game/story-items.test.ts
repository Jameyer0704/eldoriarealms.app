import { describe, expect, it } from "vitest"
import { KIND_LABELS, STORY_ITEMS, storyItemById } from "@/lib/content/story-items"
import { applyStoryItemUse, keepsakeFromLine } from "@/lib/game/story-item-inventory"
import type { InventoryItem } from "@/lib/types"

describe("story items", () => {
  it("defines twelve starter items", () => {
    expect(STORY_ITEMS).toHaveLength(12)
    expect(storyItemById("i_guest_book_page")).toBeDefined()
  })

  it("shows inspect fields for a starter item", () => {
    const item = storyItemById("i_pear_blossom_comb")!
    expect(item.name).toBeTruthy()
    expect(KIND_LABELS[item.kind]).toBe("Gift")
    expect(item.look.length).toBeLessThanOrEqual(90)
    expect(item.story.length).toBeLessThanOrEqual(200)
  })

  it("consumes honey cakes at zero quantity", () => {
    const row: InventoryItem = {
      id: "1",
      player_id: "p",
      item_name: "Honey cakes",
      item_type: "gear",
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
      properties: { storyItemId: "i_honey_cakes" },
      created_at: "",
    }
    const result = applyStoryItemUse(row)
    expect(result.usedUpMessage).toBe("Honey cakes is used up.")
  })

  it("does not consume gear uses", () => {
    const row: InventoryItem = {
      id: "2",
      player_id: "p",
      item_name: "Dawn lens",
      item_type: "gear",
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
      properties: { storyItemId: "i_dawn_lens" },
      created_at: "",
    }
    const result = applyStoryItemUse(row)
    expect(result.row?.quantity).toBe(1)
    expect(result.usedUpMessage).toBeUndefined()
  })

  it("formats keepsake from line", () => {
    const item = storyItemById("i_salt_glass_bead")!
    expect(keepsakeFromLine(item)).toBe("From Ysra Venn")
  })
})