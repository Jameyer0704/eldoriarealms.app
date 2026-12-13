import { describe, expect, it } from "vitest"
import {
  CHAPTER_TIMELINE_CAP,
  buildChapterTimeline,
  type ChapterTimelineMessage,
} from "@/lib/game/chapter-timeline"
import type { StoryBookmark } from "@/lib/game/story-bookmarks"
import type { StoryMemory } from "@/lib/game/story-memory"

function action(n: number): ChapterTimelineMessage {
  return { id: `p${n}`, eventType: "player_action", message: `action ${n}` }
}

function dice(id: string, natural: number): ChapterTimelineMessage {
  return {
    id,
    eventType: "dice_roll",
    message: `d20 ${natural}`,
    diceData: { dice: "d20", results: [natural], total: natural },
  }
}

const bookmark = (eventId: string, excerpt: string): StoryBookmark => ({
  id: eventId,
  eventId,
  excerpt,
  scene: "Rivervale",
  savedAt: "2026-01-01T00:00:00.000Z",
  contentMode: "standard",
})

describe("buildChapterTimeline", () => {
  it("returns no chapters for empty input", () => {
    expect(buildChapterTimeline({ messages: [], storyMemory: null, bookmarks: [] })).toEqual({ chapters: [] })
    expect(buildChapterTimeline({ messages: null, storyMemory: undefined, bookmarks: null })).toEqual({ chapters: [] })
  })

  it("puts the 10th player turn in Chapter 1 and the 11th in Chapter 2", () => {
    const messages = [
      ...Array.from({ length: 10 }, (_, i) => action(i + 1)),
      dice("d20", 20),
      action(11),
      dice("d1", 1),
    ]
    const timeline = buildChapterTimeline({ messages, storyMemory: null, bookmarks: [] })
    expect(timeline.chapters.map((chapter) => chapter.title)).toEqual(["Chapter 1", "Chapter 2"])
    expect(timeline.chapters[0]?.milestones.map((row) => row.messageId)).toEqual(["d20"])
    expect(timeline.chapters[0]?.milestones[0]).toMatchObject({ kind: "natural-20", label: "Natural 20" })
    expect(timeline.chapters[1]?.milestones[0]).toMatchObject({ kind: "natural-1", messageId: "d1", label: "Natural 1" })
  })

  it("keeps a bookmarked standout roll as one bookmark row", () => {
    const messages = [action(1), dice("d20", 20)]
    const timeline = buildChapterTimeline({
      messages,
      storyMemory: null,
      bookmarks: [bookmark("d20", "The lantern caught")],
    })
    expect(timeline.chapters[0]?.milestones).toHaveLength(1)
    expect(timeline.chapters[0]?.milestones[0]).toMatchObject({
      kind: "bookmark",
      messageId: "d20",
      label: "The lantern caught",
    })
  })

  it("renders a bookmark with no loaded message as a row without messageId", () => {
    const timeline = buildChapterTimeline({
      messages: [action(1)],
      storyMemory: null,
      bookmarks: [bookmark("11111111-1111-1111-1111-111111111111", "A page from earlier")],
    })
    expect(timeline.chapters[0]?.milestones[0]?.messageId).toBeUndefined()
    expect(timeline.chapters[0]?.milestones[0]?.kind).toBe("bookmark")
  })

  it("reads threads and facts and skips a missing events field", () => {
    const memory = {
      threads: [
        { id: "hollow_crown", title: "The Hollow Crown", stakes: "Names vanish", status: "open" },
        { id: "bad", title: "   ", stakes: "", status: "open" },
      ],
      facts: ["The ferry sinks at dusk", ""],
    } as unknown as StoryMemory
    const timeline = buildChapterTimeline({ messages: [], storyMemory: memory, bookmarks: [] })
    expect(timeline.chapters[0]?.title).toBe("Chapter 1")
    expect(timeline.chapters[0]?.milestones.map((row) => row.label)).toEqual([
      "The Hollow Crown",
      "The ferry sinks at dusk",
    ])
    expect(timeline.chapters[0]?.milestones.every((row) => row.messageId === undefined && row.kind === "memory")).toBe(
      true,
    )
    expect(timeline.chapters[0]?.milestones[0]?.detail).toBe("Still open")
  })

  it("drops nulls, duplicate ids, and non-d20 rolls", () => {
    const messages = [
      null,
      { id: "", eventType: "dice_roll", message: "nope" },
      dice("d20", 20),
      dice("d20", 14),
      { id: "coin", eventType: "dice_roll", message: "coin", diceData: { dice: "1d6", results: [6], total: 6 } },
      { id: "bad-dice", eventType: "dice_roll", message: "bad", diceData: { dice: 20 } },
      action(1),
    ] as unknown as ChapterTimelineMessage[]
    const timeline = buildChapterTimeline({ messages, storyMemory: null, bookmarks: [] })
    const ids = timeline.chapters.flatMap((chapter) => chapter.milestones.map((row) => row.messageId))
    expect(ids).toEqual(["d20"])
  })

  it("keeps Chapter 1 and never more than CHAPTER_TIMELINE_CAP chapters", () => {
    const messages: ChapterTimelineMessage[] = []
    for (let n = 1; n <= 90; n += 1) {
      messages.push(action(n))
      if (n % 10 === 0) messages.push(dice(`d${n}`, 20))
    }
    const memory = {
      threads: [{ id: "t", title: "Opening thread", stakes: "", status: "open" }],
      facts: [],
    } as unknown as StoryMemory
    const timeline = buildChapterTimeline({ messages, storyMemory: memory, bookmarks: [] })
    expect(timeline.chapters.length).toBeLessThanOrEqual(CHAPTER_TIMELINE_CAP)
    expect(timeline.chapters.length).toBeGreaterThan(1)
    expect(timeline.chapters[0]?.title).toBe("Chapter 1")
    expect(timeline.chapters[0]?.milestones.some((row) => row.kind === "memory")).toBe(true)
    expect(timeline.chapters.at(-1)?.title).toBe("Chapter 9")
  })

  const EVENT_A = "11111111-1111-4111-8111-111111111111"

  it("adds reaction badges without evicting milestones", () => {
    const messages: ChapterTimelineMessage[] = [
      action(1),
      dice("d20", 20),
      { id: EVENT_A, eventType: "narration", message: "A hush fell" },
    ]
    const without = buildChapterTimeline({ messages, storyMemory: null, bookmarks: [] })
    const withReaction = buildChapterTimeline({
      messages,
      storyMemory: null,
      bookmarks: [],
      reactions: { [EVENT_A]: "chills" },
    })
    expect(withReaction.chapters[0]?.milestones.length).toBe(without.chapters[0]?.milestones.length)
    expect(withReaction.chapters[0]?.reactions).toEqual([{ messageId: EVENT_A, label: "Chills" }])
    const bookmarked = buildChapterTimeline({
      messages,
      storyMemory: null,
      bookmarks: [bookmark(EVENT_A, "A hush fell")],
      reactions: { [EVENT_A]: "chills" },
    })
    expect(bookmarked.chapters[0]?.milestones.some((row) => row.kind === "bookmark" && row.messageId === EVENT_A)).toBe(
      true,
    )
    expect(bookmarked.chapters[0]?.reactions).toEqual([{ messageId: EVENT_A, label: "Chills" }])
  })

  it("caps reaction badges per chapter and shows reaction-only chapters", () => {
    const messages: ChapterTimelineMessage[] = [
      action(1),
      ...Array.from({ length: 5 }, (_, i) => ({
        id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
        eventType: "narration" as const,
        message: `beat ${i}`,
      })),
    ]
    const reactions: Record<string, "favorite"> = {}
    for (let i = 0; i < 5; i++) {
      reactions[`00000000-0000-4000-8000-${String(i).padStart(12, "0")}`] = "favorite"
    }
    const timeline = buildChapterTimeline({ messages, storyMemory: null, bookmarks: [], reactions })
    expect(timeline.chapters[0]?.reactions).toHaveLength(4)
    const lone = buildChapterTimeline({
      messages: [{ id: EVENT_A, eventType: "narration", message: "Only a mark" }],
      storyMemory: null,
      bookmarks: [],
      reactions: { [EVENT_A]: "favorite" },
    })
    expect(lone.chapters).toHaveLength(1)
    expect(lone.chapters[0]?.milestones).toHaveLength(0)
    expect(lone.chapters[0]?.reactions).toHaveLength(1)
  })

  it("does not throw when bookmarks and memory are malformed", () => {
    expect(() =>
      buildChapterTimeline({
        messages: [
          { id: "ok", eventType: "player_action", message: "go" },
          { id: "ok", eventType: "dice_roll", message: "again", diceData: { dice: "d20", results: [1], total: 1 } },
        ] as ChapterTimelineMessage[],
        storyMemory: { threads: "nope", facts: [12, "  A real note  "] } as unknown as StoryMemory,
        bookmarks: [{ eventId: "", excerpt: "nope" }, null, bookmark("missing", "Saved line")] as unknown as StoryBookmark[],
      }),
    ).not.toThrow()
  })
})