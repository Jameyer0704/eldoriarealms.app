import { describe, expect, it } from "vitest"
import {
  kindPlaceholderEmoji,
  storyItemIconBasename,
  storyItemIconSrc,
  normalizeItemRarity,
} from "@/lib/game/item-icons"
import { STORY_ITEMS } from "@/lib/content/story-items"

describe("item icons", () => {
  it("maps all twelve story items to cartoon webp paths", () => {
    for (const item of STORY_ITEMS) {
      expect(storyItemIconBasename(item.id)).toBe(item.id)
      expect(storyItemIconSrc(item.id)).toBe(
        `/images/eldoria/cartoon/items/${storyItemIconBasename(item.id)}.webp`,
      )
    }
  })

  it("provides kind placeholders", () => {
    expect(kindPlaceholderEmoji("gift")).toBeTruthy()
    expect(kindPlaceholderEmoji("relic")).toBeTruthy()
  })

  it("normalizes rarity keys", () => {
    expect(normalizeItemRarity("very rare")).toBe("very_rare")
    expect(normalizeItemRarity("very_rare")).toBe("very_rare")
    expect(normalizeItemRarity("legendary")).toBe("legendary")
  })
})