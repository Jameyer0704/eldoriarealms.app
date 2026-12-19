import type { ItemKind } from "@/lib/content/story-items"

/** WebP filename is the story item id (e.g. `i_pear_blossom_comb.webp`). */
export function storyItemIconBasename(storyItemId: string): string {
  return storyItemId
}

export function storyItemIconSrc(storyItemId: string): string {
  return `/images/eldoria/cartoon/items/${storyItemIconBasename(storyItemId)}.webp`
}

export const EMPTY_SATCHEL_VIGNETTE_SRC =
  "/images/eldoria/cartoon/ui/empty-satchel.webp"

export type ItemRarityKey =
  | "common"
  | "uncommon"
  | "rare"
  | "very_rare"
  | "legendary"

export function normalizeItemRarity(
  raw: string | null | undefined,
): ItemRarityKey {
  if (!raw) return "common"
  const key = raw.toLowerCase().replaceAll(" ", "_").replaceAll("-", "_")
  if (
    key === "uncommon" ||
    key === "rare" ||
    key === "very_rare" ||
    key === "legendary"
  ) {
    return key
  }
  return "common"
}

export function kindPlaceholderEmoji(kind: ItemKind): string {
  switch (kind) {
    case "gift":
      return "🌹"
    case "keepsake":
      return "💗"
    case "gear":
      return "⚓"
    case "consumable":
      return "✨"
    case "relic":
      return "🌙"
    default:
      return "✦"
  }
}