import { d20BannerModel } from "@/lib/game/dice-summary"
import type { DiceRoll } from "@/lib/types"
import type { StoryMemory } from "@/lib/game/story-memory"

export const CHAPTER_TURN_SIZE = 10
export const CHAPTER_SCAN_CAP = 400
export const CHAPTER_TIMELINE_CAP = 8
export const CHAPTER_MILESTONE_CAP = 6
export const CHAPTER_MEMORY_CAP = 6
export const CHAPTER_LABEL_MAX = 72

export type ChapterMilestoneKind = "memory" | "bookmark" | "natural-20" | "natural-1"

export interface ChapterMilestone {
  id: string
  kind: ChapterMilestoneKind
  label: string
  detail: string
  messageId?: string
}

export interface ChapterBucket {
  number: number
  title: string
  milestones: ChapterMilestone[]
}

export interface ChapterTimeline {
  chapters: ChapterBucket[]
}

export interface ChapterTimelineMessage {
  id: string
  eventType: "narration" | "combat" | "player_action" | "system" | "dice_roll" | "loot" | "level_up"
  message: string
  diceData?: unknown
}

export interface ChapterTimelineBookmark {
  eventId: string
  excerpt: string
  scene?: string
}

const EVENT_TYPES = new Set<ChapterTimelineMessage["eventType"]>([
  "narration",
  "combat",
  "player_action",
  "system",
  "dice_roll",
  "loot",
  "level_up",
])

function clip(value: string, max: number): string {
  const text = value.replace(/\s+/g, " ").trim()
  if (!text) return ""
  if (text.length <= max) return text
  return `${text.slice(0, max - 1).trimEnd()}…`
}

function asMessages(raw: readonly ChapterTimelineMessage[] | null | undefined): ChapterTimelineMessage[] {
  if (!Array.isArray(raw)) return []
  const out: ChapterTimelineMessage[] = []
  const seen = new Set<string>()
  const windowed = raw.slice(-CHAPTER_SCAN_CAP)
  for (const item of windowed) {
    if (!item || typeof item !== "object") continue
    if (typeof item.id !== "string" || !item.id || seen.has(item.id)) continue
    if (!EVENT_TYPES.has(item.eventType)) continue
    seen.add(item.id)
    out.push(item)
  }
  return out
}

function standoutNatural(diceData: unknown): 20 | 1 | null {
  if (!diceData || typeof diceData !== "object") return null
  const dice = (diceData as { dice?: unknown }).dice
  if (typeof dice !== "string") return null
  try {
    const model = d20BannerModel(diceData as DiceRoll)
    if (!model) return null
    if (model.natural === 20) return 20
    if (model.natural === 1) return 1
    return null
  } catch {
    return null
  }
}

function memoryBeats(memory: StoryMemory | null | undefined): ChapterMilestone[] {
  if (!memory || typeof memory !== "object") return []
  const beats: ChapterMilestone[] = []
  const seen = new Set<string>()
  const push = (label: string, detail: string) => {
    const text = clip(label, CHAPTER_LABEL_MAX)
    const key = text.toLowerCase()
    if (!text || seen.has(key) || beats.length >= CHAPTER_MEMORY_CAP) return
    seen.add(key)
    beats.push({ id: `memory:${beats.length}:${key.slice(0, 24)}`, kind: "memory", label: text, detail })
  }
  const threads = Array.isArray(memory.threads) ? memory.threads : []
  for (const thread of threads) {
    if (!thread || typeof thread.title !== "string") continue
    push(thread.title, thread.status === "resolved" ? "Settled" : "Still open")
  }
  const facts = Array.isArray(memory.facts) ? memory.facts : []
  for (const fact of facts) {
    if (typeof fact !== "string") continue
    push(fact, "Story note")
  }
  return beats
}

function asBookmarks(raw: readonly ChapterTimelineBookmark[] | null | undefined): ChapterTimelineBookmark[] {
  if (!Array.isArray(raw)) return []
  const out: ChapterTimelineBookmark[] = []
  const seen = new Set<string>()
  for (const item of raw) {
    if (!item || typeof item !== "object") continue
    if (typeof item.eventId !== "string" || !item.eventId || seen.has(item.eventId)) continue
    if (typeof item.excerpt !== "string" || !clip(item.excerpt, CHAPTER_LABEL_MAX)) continue
    seen.add(item.eventId)
    out.push(item)
  }
  return out
}

export function buildChapterTimeline(input: {
  messages: readonly ChapterTimelineMessage[] | null | undefined
  storyMemory: StoryMemory | null | undefined
  bookmarks: readonly ChapterTimelineBookmark[] | null | undefined
}): ChapterTimeline {
  const messages = asMessages(input?.messages)
  const loaded = new Set(messages.map((message) => message.id))
  const bookmarks = asBookmarks(input?.bookmarks)
  const bookmarkById = new Map(bookmarks.map((row) => [row.eventId, row]))
  const buckets = new Map<number, ChapterMilestone[]>()
  const ensure = (chapterNumber: number) => {
    const existing = buckets.get(chapterNumber)
    if (existing) return existing
    const created: ChapterMilestone[] = []
    buckets.set(chapterNumber, created)
    return created
  }

  const opening = memoryBeats(input?.storyMemory)
  if (opening.length > 0) ensure(1).push(...opening)

  let turns = 0
  for (const message of messages) {
    if (message.eventType === "player_action") turns += 1
    const chapterNumber = Math.max(1, Math.ceil(turns / CHAPTER_TURN_SIZE))
    const saved = bookmarkById.get(message.id)
    if (saved) {
      ensure(chapterNumber).push({
        id: `bookmark:${message.id}`,
        kind: "bookmark",
        label: clip(saved.excerpt, CHAPTER_LABEL_MAX),
        detail: clip(typeof saved.scene === "string" ? saved.scene : "", 80) || "Saved page",
        messageId: message.id,
      })
      continue
    }
    if (message.eventType !== "dice_roll") continue
    const natural = standoutNatural(message.diceData)
    if (!natural) continue
    ensure(chapterNumber).push({
      id: `dice:${message.id}`,
      kind: natural === 20 ? "natural-20" : "natural-1",
      label: natural === 20 ? "Natural 20" : "Natural 1",
      detail: natural === 20 ? "A d20 showed 20." : "A d20 showed 1.",
      messageId: message.id,
    })
  }

  const lastChapter = buckets.size > 0 ? Math.max(...buckets.keys()) : 1
  for (const saved of bookmarks) {
    if (loaded.has(saved.eventId)) continue
    ensure(lastChapter).push({
      id: `bookmark:${saved.eventId}`,
      kind: "bookmark",
      label: clip(saved.excerpt, CHAPTER_LABEL_MAX),
      detail: clip(typeof saved.scene === "string" ? saved.scene : "", 80) || "Saved page",
    })
  }

  const sorted = [...buckets.keys()].sort((a, b) => a - b)
  let bounded = sorted
  if (sorted.length > CHAPTER_TIMELINE_CAP) {
    const tail = sorted.slice(-(CHAPTER_TIMELINE_CAP - 1))
    bounded = sorted[0] === 1 && !tail.includes(1) ? [1, ...tail] : sorted.slice(-CHAPTER_TIMELINE_CAP)
  }

  const chapters: ChapterBucket[] = []
  for (const number of bounded) {
    const milestones = (buckets.get(number) ?? []).slice(0, CHAPTER_MILESTONE_CAP)
    if (milestones.length === 0) continue
    chapters.push({ number, title: `Chapter ${number}`, milestones })
  }
  return { chapters }
}