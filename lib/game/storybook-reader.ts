import { CHAPTER_SCAN_CAP, storyChapterNumber } from "@/lib/game/chapter-timeline"
import { decodeNarrationMessage } from "@/lib/game/dm-choices"

export const STORYBOOK_WORDS_PER_MINUTE = 200

export interface StorybookMessage {
  id: string
  eventType: string
  message: string
}

export interface StorybookEntry {
  id: string
  kind: "narration" | "action"
  text: string
}

export interface StorybookChapter {
  number: number
  title: string
  entries: StorybookEntry[]
  wordCount: number
}

export interface Storybook {
  title: string
  chapters: StorybookChapter[]
  wordCount: number
  readingMinutes: number
}

const NOTE_TOKEN = "player" + "Notes"
const DEBUG_TEXT = new RegExp(
  ["STORY_INIT_LOCK", "__choices__", "__char_meta", "lookVibe", "formatGenderForPortrait", NOTE_TOKEN].join("|"),
)

export function countWords(text: string): number {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).length
}

export function readingMinutes(wordCount: number): number {
  if (!Number.isFinite(wordCount) || wordCount <= 0) return 0
  return Math.max(1, Math.ceil(wordCount / STORYBOOK_WORDS_PER_MINUTE))
}

function clean(raw: string): string {
  return raw.replace(/\u0000/g, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim()
}

export function formatStorybookProse(raw: string, kind: "narration" | "action"): string | null {
  if (typeof raw !== "string") return null
  const decoded = kind === "narration" ? decodeNarrationMessage(raw).narration : raw
  const text = clean(decoded).replace(/\n{3,}/g, "\n\n")
  if (!text || DEBUG_TEXT.test(text)) return null
  return text
}

export function buildStorybook(input: {
  title: string
  messages: readonly StorybookMessage[] | null | undefined
}): Storybook {
  const title = (typeof input?.title === "string" ? input.title : "").trim().slice(0, 120) || "Eldoria"
  const raw = Array.isArray(input?.messages) ? input.messages.slice(-CHAPTER_SCAN_CAP) : []
  const seen = new Set<string>()
  const buckets = new Map<number, StorybookEntry[]>()
  let turns = 0
  for (const item of raw) {
    if (!item || typeof item !== "object") continue
    if (typeof item.id !== "string" || !item.id || seen.has(item.id)) continue
    if (typeof item.eventType !== "string" || typeof item.message !== "string") continue
    seen.add(item.id)
    if (item.eventType === "player_action") turns += 1
    if (item.eventType !== "narration" && item.eventType !== "player_action") continue
    const kind = item.eventType === "narration" ? "narration" : "action"
    const text = formatStorybookProse(item.message, kind)
    if (!text) continue
    const number = storyChapterNumber(turns)
    const list = buckets.get(number) ?? []
    list.push({ id: item.id, kind, text })
    buckets.set(number, list)
  }
  const chapters: StorybookChapter[] = [...buckets.keys()]
    .sort((a, b) => a - b)
    .map((number) => {
      const entries = buckets.get(number) ?? []
      const wordCount = entries.reduce((sum, entry) => sum + countWords(entry.text), 0)
      return { number, title: `Chapter ${number}`, entries, wordCount }
    })
  const wordCount = chapters.reduce((sum, chapter) => sum + chapter.wordCount, 0)
  return { title, chapters, wordCount, readingMinutes: readingMinutes(wordCount) }
}