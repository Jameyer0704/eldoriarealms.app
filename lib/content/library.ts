export type LibraryKind = "item" | "npc" | "quest" | "power"

export interface LibraryRow {
  kind: LibraryKind
  id: string
  name: string
  /** One sensory sentence. Unique across the whole catalog. ≤ 90 characters. */
  sensory: string
  /** One mechanical sentence. ≤ 80 characters. Not a price. */
  mechanical: string
}

export interface LibraryItem extends LibraryRow {
  kind: "item"
  regionId: string
  itemType: "weapon" | "armor" | "gear" | "supply" | "keepsake" | "relic"
}

export interface LibraryNpc extends LibraryRow {
  kind: "npc"
  regionId: string
  bondId: string
  voice: string
  want: string
  gender: "woman" | "man" | "enby"
}

export interface LibraryQuestObjective {
  id: string
  text: string
}

export interface LibraryQuest extends LibraryRow {
  kind: "quest"
  regionId: string
  objectives: [LibraryQuestObjective, LibraryQuestObjective, LibraryQuestObjective]
}

export interface LibraryPower extends LibraryRow {
  kind: "power"
  regionId: string
  cost: string
  consequence: string
}

export function formatLibraryRow(row: LibraryRow): string {
  return `${row.kind}:${row.id} | ${row.name} | ${row.sensory} | ${row.mechanical}`
}

/** Contiguous banned substrings for catalog copy lint. */
export const LIBRARY_CATALOG_BANNED = /mature|adult|nsfw|erotica|18\+|21\+/i

export function libraryCatalogBanned(text: string): boolean {
  return LIBRARY_CATALOG_BANNED.test(text)
}

export function firstSixWords(sensory: string): string {
  return sensory
    .trim()
    .split(/\s+/)
    .slice(0, 6)
    .join(" ")
    .toLowerCase()
}

