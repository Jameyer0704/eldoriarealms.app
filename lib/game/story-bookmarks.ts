import { decodeNarrationMessage } from "@/lib/game/dm-choices"
import type { StoryMemory } from "@/lib/game/story-memory"

export const BOOKMARK_CAP = 25
export const BOOKMARK_EXCERPT_MAX = 280

export type BookmarkContentMode = "standard" | "mature"

export interface StoryBookmark {
  id: string
  eventId: string
  excerpt: string
  scene: string
  savedAt: string
  contentMode: BookmarkContentMode
}

export function bookmarkContentMode(raw: string | null | undefined): BookmarkContentMode {
  return raw === "mature" ? "mature" : "standard"
}

export function bookmarkExcerpt(message: string): string {
  let text = decodeNarrationMessage(message).narration
  text = text.replace(/\s+/g, " ").trim()
  if (!text) return ""
  if (text.length <= BOOKMARK_EXCERPT_MAX) return text
  let cut = text.slice(0, BOOKMARK_EXCERPT_MAX - 1).trimEnd()
  const space = cut.lastIndexOf(" ")
  if (space > 180) cut = cut.slice(0, space)
  return `${cut}…`
}

export function parseBookmarks(raw: unknown): StoryBookmark[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out: StoryBookmark[] = []
  const seen = new Set<string>()
  for (const item of raw) {
    if (!item || typeof item !== "object") continue
    const o = item as Record<string, unknown>
    const eventId = typeof o.eventId === "string" ? o.eventId : typeof o.id === "string" ? o.id : ""
    if (!eventId || !/^[0-9a-f-]{36}$/i.test(eventId) || seen.has(eventId)) continue
    const excerpt = typeof o.excerpt === "string" ? o.excerpt.trim().slice(0, BOOKMARK_EXCERPT_MAX) : ""
    if (!excerpt) continue
    const scene = typeof o.scene === "string" ? o.scene.trim().slice(0, 80) : ""
    const savedAt =
      typeof o.savedAt === "string" && !Number.isNaN(Date.parse(o.savedAt))
        ? o.savedAt
        : "1970-01-01T00:00:00.000Z"
    const mode = o.contentMode === "mature" ? "mature" : o.contentMode === "standard" ? "standard" : null
    if (!mode) continue
    seen.add(eventId)
    out.push({
      id: eventId,
      eventId,
      excerpt,
      scene,
      savedAt,
      contentMode: mode,
    })
    if (out.length >= BOOKMARK_CAP) break
  }
  return out.length > 0 ? out : undefined
}

export function replaceBookmarks(
  memory: StoryMemory,
  bookmarks: StoryBookmark[] | undefined,
): StoryMemory {
  if (bookmarks && bookmarks.length > 0) {
    return { ...memory, bookmarks }
  }
  const { bookmarks: _drop, ...rest } = memory
  return rest as StoryMemory
}

export function applyBookmarkToggle(
  memory: StoryMemory,
  bookmark: StoryBookmark,
): { memory: StoryMemory; saved: boolean; code?: "FULL" } {
  const current = memory.bookmarks ?? []
  const existing = current.find((row) => row.eventId === bookmark.eventId)
  if (existing) {
    const next = current.filter((row) => row.eventId !== bookmark.eventId)
    return { memory: replaceBookmarks(memory, next.length > 0 ? next : undefined), saved: false }
  }
  if (current.length >= BOOKMARK_CAP) {
    return { memory, saved: false, code: "FULL" }
  }
  return {
    memory: { ...memory, bookmarks: [bookmark, ...current] },
    saved: true,
  }
}