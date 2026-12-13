import { decodeNarrationMessage } from "@/lib/game/dm-choices"

export const TRANSCRIPT_QUERY_MAX = 80
export const TRANSCRIPT_SCAN_CAP = 400
export const TRANSCRIPT_MATCH_CAP = 40
export const TRANSCRIPT_SNIPPET_RADIUS = 42
export const TRANSCRIPT_HIGHLIGHT_MS = 1800

export const TRANSCRIPT_FILTERS = [
  { id: "all", label: "All" },
  { id: "narration", label: "Narration" },
  { id: "actions", label: "My Actions" },
  { id: "dice", label: "Dice Rolls" },
  { id: "bookmarked", label: "Bookmarked" },
  { id: "reacted", label: "Reacted" },
] as const

export type TranscriptFilter = (typeof TRANSCRIPT_FILTERS)[number]["id"]

export interface TranscriptSearchMessage {
  id: string
  eventType: "narration" | "combat" | "player_action" | "system" | "dice_roll" | "loot" | "level_up"
  message: string
  playerId: string | null
}

export interface TranscriptSnippet {
  before: string
  match: string
  after: string
  matchStart: number
  matchEnd: number
}

export interface TranscriptSearchHit {
  messageId: string
  eventType: TranscriptSearchMessage["eventType"]
  snippet: TranscriptSnippet
}

export interface TranscriptSearchResult {
  hits: TranscriptSearchHit[]
  truncated: boolean
}

export function transcriptSearchText(message: TranscriptSearchMessage): string {
  const raw = typeof message?.message === "string" ? message.message : ""
  if (message?.eventType === "narration") return decodeNarrationMessage(raw).narration
  return raw
}

function normalizeQuery(query: string): string | null {
  const trimmed = query.trim().slice(0, TRANSCRIPT_QUERY_MAX)
  if (!trimmed) return null
  const lower = trimmed.toLowerCase()
  if (lower.length !== trimmed.length) return null
  return lower
}

export function transcriptSnippet(text: string, query: string): TranscriptSnippet | null {
  const needle = normalizeQuery(query)
  if (!needle) return null
  const lower = text.toLowerCase()
  let start = -1
  if (lower.length === text.length) {
    start = lower.indexOf(needle)
  } else {
    for (let i = 0; i + needle.length <= text.length; i++) {
      if (text.slice(i, i + needle.length).toLowerCase() === needle) {
        start = i
        break
      }
    }
  }
  if (start < 0) return null
  const end = start + needle.length
  const rawStart = Math.max(0, start - TRANSCRIPT_SNIPPET_RADIUS)
  const rawEnd = Math.min(text.length, end + TRANSCRIPT_SNIPPET_RADIUS)
  const beforeCore = text.slice(rawStart, start)
  const afterCore = text.slice(end, rawEnd)
  return {
    before: `${rawStart > 0 ? "…" : ""}${beforeCore}`,
    match: text.slice(start, end),
    after: `${afterCore}${rawEnd < text.length ? "…" : ""}`,
    matchStart: start,
    matchEnd: end,
  }
}

function passesFilter(
  message: TranscriptSearchMessage,
  filter: TranscriptFilter,
  currentPlayerId: string,
  bookmarked: ReadonlySet<string>,
  reacted: ReadonlySet<string>,
): boolean {
  if (filter === "all") return true
  if (filter === "narration") return message.eventType === "narration"
  if (filter === "actions") return message.eventType === "player_action" && message.playerId === currentPlayerId
  if (filter === "dice") return message.eventType === "dice_roll"
  if (filter === "bookmarked") return bookmarked.has(message.id)
  if (filter === "reacted") return reacted.has(message.id)
  return false
}

export function searchTranscript(input: {
  messages: readonly TranscriptSearchMessage[]
  query: string
  filter: TranscriptFilter
  currentPlayerId: string
  bookmarkedIds: readonly string[]
  reactedIds?: readonly string[]
}): TranscriptSearchResult {
  if (!normalizeQuery(input.query)) return { hits: [], truncated: false }
  const messages = Array.isArray(input.messages) ? input.messages : []
  const scanned = messages.slice(-TRANSCRIPT_SCAN_CAP)
  const windowTruncated = messages.length > scanned.length
  const bookmarked = new Set(Array.isArray(input.bookmarkedIds) ? input.bookmarkedIds : [])
  const reacted = new Set(Array.isArray(input.reactedIds) ? input.reactedIds : [])
  const found: TranscriptSearchHit[] = []
  const seen = new Set<string>()
  for (const message of scanned) {
    if (!message || typeof message.id !== "string" || !message.id || seen.has(message.id)) continue
    if (!passesFilter(message, input.filter, input.currentPlayerId, bookmarked, reacted)) continue
    const snippet = transcriptSnippet(transcriptSearchText(message), input.query)
    if (!snippet) continue
    seen.add(message.id)
    found.push({ messageId: message.id, eventType: message.eventType, snippet })
  }
  const truncated = windowTruncated || found.length > TRANSCRIPT_MATCH_CAP
  const hits = found.slice(-TRANSCRIPT_MATCH_CAP).reverse()
  return { hits, truncated }
}