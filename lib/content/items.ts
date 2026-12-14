import type { LibraryItem } from "@/lib/content/library"
import { CANONICAL_LIBRARY_ITEMS } from "@/lib/content/items-canonical"
import { REGION_ITEMS } from "@/lib/content/items-regions"

/** 500 items — 58 canonical + 442 region. */
export const ITEMS: LibraryItem[] = [...CANONICAL_LIBRARY_ITEMS, ...REGION_ITEMS]

export function lookupItem(id: string): LibraryItem | undefined {
  return ITEMS.find((item) => item.id === id)
}

export const ITEM_BY_NAME: Record<string, LibraryItem> = Object.fromEntries(
  ITEMS.map((item) => [item.name.toLowerCase(), item]),
)
