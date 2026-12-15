import { placeLabel } from "@/lib/game/place-label"
import type { CampaignLibraryCard } from "@/lib/game/campaign-library"

export const ADVENTURE_PINS_KEY = "eldoria:adventure-pins"
const SESSION_ID = /^[0-9a-f-]{36}$/i
const PIN_CAP = 40

export type AdventureFilter = "all" | "solo" | "coop" | "pinned"
export type AdventureSort = "recent" | "turns" | "newest"

export const ADVENTURE_FILTERS: readonly { id: AdventureFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "solo", label: "Solo" },
  { id: "coop", label: "Co-op" },
  { id: "pinned", label: "Pinned" },
] as const

export const ADVENTURE_SORTS: readonly { id: AdventureSort; label: string }[] = [
  { id: "recent", label: "Recent" },
  { id: "turns", label: "Turns" },
  { id: "newest", label: "Newest" },
] as const

function compareSessionId(a: CampaignLibraryCard, b: CampaignLibraryCard): number {
  return a.sessionId.localeCompare(b.sessionId)
}

function sortRecent(a: CampaignLibraryCard, b: CampaignLibraryCard): number {
  const aMs = a.lastPlayedAt ? Date.parse(a.lastPlayedAt) : Number.NaN
  const bMs = b.lastPlayedAt ? Date.parse(b.lastPlayedAt) : Number.NaN
  const aOk = !Number.isNaN(aMs)
  const bOk = !Number.isNaN(bMs)
  if (aOk && bOk) {
    if (aMs !== bMs) return bMs - aMs
    return compareSessionId(a, b)
  }
  if (aOk && !bOk) return -1
  if (!aOk && bOk) return 1
  return compareSessionId(a, b)
}

function sortTurns(a: CampaignLibraryCard, b: CampaignLibraryCard): number {
  if (a.turnCount !== b.turnCount) return b.turnCount - a.turnCount
  const recent = sortRecent(a, b)
  if (recent !== 0) return recent
  return compareSessionId(a, b)
}

function sortNewest(a: CampaignLibraryCard, b: CampaignLibraryCard): number {
  const aMs = a.createdAt ? Date.parse(a.createdAt) : Number.NaN
  const bMs = b.createdAt ? Date.parse(b.createdAt) : Number.NaN
  const aOk = !Number.isNaN(aMs) && a.createdAt !== ""
  const bOk = !Number.isNaN(bMs) && b.createdAt !== ""
  if (aOk && bOk) {
    if (aMs !== bMs) return bMs - aMs
    return compareSessionId(a, b)
  }
  if (aOk && !bOk) return -1
  if (!aOk && bOk) return 1
  return compareSessionId(a, b)
}

function sortCards(cards: CampaignLibraryCard[], sort: AdventureSort): void {
  const fn = sort === "turns" ? sortTurns : sort === "newest" ? sortNewest : sortRecent
  cards.sort(fn)
}

function pinnedFirst(
  cards: CampaignLibraryCard[],
  pinnedIds: readonly string[],
  sort: AdventureSort,
): CampaignLibraryCard[] {
  const pinnedSet = new Set(pinnedIds)
  const pinned: CampaignLibraryCard[] = []
  const rest: CampaignLibraryCard[] = []
  for (const card of cards) {
    if (pinnedSet.has(card.sessionId)) pinned.push(card)
    else rest.push(card)
  }
  sortCards(pinned, sort)
  sortCards(rest, sort)
  return [...pinned, ...rest]
}

function matchesQuery(card: CampaignLibraryCard, rawQuery: string): boolean {
  const trimmed = rawQuery.trim()
  if (!trimmed) return true
  const sliced = trimmed.slice(0, 80)
  const needle = sliced.toLowerCase()
  if (needle.length !== sliced.length) return false
  const haystack = [card.name, card.characterName ?? "", card.location, placeLabel(card.location), card.scenarioLabel ?? ""]
    .join("\n")
    .toLowerCase()
  return haystack.indexOf(needle) !== -1
}

export function filterAdventures(input: {
  cards: readonly CampaignLibraryCard[]
  query: string
  filter: AdventureFilter
  sort: AdventureSort
  pinnedIds: readonly string[]
}): CampaignLibraryCard[] {
  let rows = [...input.cards]
  if (input.filter === "solo") rows = rows.filter((c) => c.party === "solo")
  else if (input.filter === "coop") rows = rows.filter((c) => c.party === "coop")
  else if (input.filter === "pinned") {
    const pinned = new Set(input.pinnedIds)
    rows = rows.filter((c) => pinned.has(c.sessionId))
  }
  if (input.query.trim()) {
    rows = rows.filter((c) => matchesQuery(c, input.query))
  }
  return pinnedFirst(rows, input.pinnedIds, input.sort)
}

export function readAdventurePins(storage: Storage | null | undefined): string[] {
  if (!storage) return []
  try {
    const raw = storage.getItem(ADVENTURE_PINS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    const out: string[] = []
    for (const row of parsed) {
      if (typeof row !== "string" || !SESSION_ID.test(row) || out.includes(row)) continue
      out.push(row)
      if (out.length >= PIN_CAP) break
    }
    return out
  } catch {
    return []
  }
}

export function toggleAdventurePin(storage: Storage | null | undefined, sessionId: string): string[] {
  const current = readAdventurePins(storage)
  if (!SESSION_ID.test(sessionId)) return current
  const next = current.includes(sessionId)
    ? current.filter((id) => id !== sessionId)
    : current.length >= PIN_CAP
      ? [...current.slice(1), sessionId]
      : [...current, sessionId]
  if (!storage) return next
  try {
    storage.setItem(ADVENTURE_PINS_KEY, JSON.stringify(next))
    return next
  } catch {
    return current
  }
}
