import { describe, expect, it } from "vitest"
import { compactMemoryForPrompt, createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"
import {
  BOOKMARK_CAP,
  applyBookmarkToggle,
  bookmarkExcerpt,
  parseBookmarks,
  replaceBookmarks,
  type StoryBookmark,
} from "@/lib/game/story-bookmarks"

const EVENT_A = "11111111-1111-4111-8111-111111111111"
const EVENT_B = "22222222-2222-4222-8222-222222222222"

function bookmark(eventId: string, excerpt = "The lantern caught the rain."): StoryBookmark {
  return {
    id: eventId,
    eventId,
    excerpt,
    scene: "Rivervale",
    savedAt: "2026-01-01T00:00:00.000Z",
    contentMode: "standard",
  }
}

describe("story bookmarks", () => {
  it("caps the excerpt and strips the choice block", () => {
    const long = `${"word ".repeat(200)}[CHOICES]["Go"]`
    const excerpt = bookmarkExcerpt(`Once upon a dusk. ${long}`)
    expect(excerpt.length).toBeLessThanOrEqual(280)
    expect(excerpt.endsWith("…")).toBe(true)
    expect(excerpt).not.toMatch(/CHOICES/)
    expect(bookmarkExcerpt("   ")).toBe("")
  })

  it("drops junk, dedupes, and keeps at most 25", () => {
    const many = Array.from({ length: 30 }, (_, i) => ({
      eventId: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
      excerpt: `Page ${i}`,
      scene: "x".repeat(200),
      savedAt: "not-a-date",
      contentMode: "standard",
    }))
    many.push({ eventId: EVENT_A, excerpt: "  hi  ", scene: "Rivervale", savedAt: "2026-01-02T00:00:00.000Z", contentMode: "nope" })
    const parsed = parseBookmarks([
      bookmark(EVENT_A),
      { ...bookmark(EVENT_A), excerpt: "second" },
      ...many,
    ])
    expect(parsed).toHaveLength(BOOKMARK_CAP)
    expect(parsed?.filter((row) => row.eventId === EVENT_A)).toHaveLength(1)
    expect(parsed?.every((row) => row.scene.length <= 80)).toBe(true)
    expect(parseBookmarks("nope")).toBeUndefined()
  })

  it("round-trips through story memory and stays out of the model prompt", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.bookmarks = [bookmark(EVENT_A, "ZEPHYR-BOOKMARK-SENTINEL")]
    const parsed = parseStoryMemory(JSON.parse(JSON.stringify(memory)))
    expect(parsed?.bookmarks?.[0]?.excerpt).toBe("ZEPHYR-BOOKMARK-SENTINEL")
    expect(parsed?.bookmarks?.[0]?.contentMode).toBe("standard")
    const junk = parseStoryMemory({ ...memory, bookmarks: "evil" })
    expect(junk?.bookmarks).toBeUndefined()
    expect(compactMemoryForPrompt(parsed!)).not.toContain("ZEPHYR-BOOKMARK-SENTINEL")
  })

  it("toggles off, refuses a 26th add, and still removes at the cap", () => {
    let memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const added = applyBookmarkToggle(memory, bookmark(EVENT_A))
    expect(added.saved).toBe(true)
    expect(added.memory.bookmarks).toHaveLength(1)
    const removed = applyBookmarkToggle(added.memory, bookmark(EVENT_A))
    expect(removed.saved).toBe(false)
    expect(removed.memory.bookmarks).toBeUndefined()

    memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.bookmarks = Array.from({ length: BOOKMARK_CAP }, (_, i) =>
      bookmark(`00000000-0000-4000-8000-${String(i).padStart(12, "0")}`),
    )
    const full = applyBookmarkToggle(memory, bookmark(EVENT_B))
    expect(full.code).toBe("FULL")
    expect(full.memory.bookmarks).toHaveLength(BOOKMARK_CAP)
    const gone = applyBookmarkToggle(memory, memory.bookmarks[0]!)
    expect(gone.saved).toBe(false)
    expect(gone.memory.bookmarks).toHaveLength(BOOKMARK_CAP - 1)
  })

  it("replaces bookmarks from the fresh row", () => {
    const base = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    base.bookmarks = [bookmark(EVENT_A, "old")]
    const fresh = [bookmark(EVENT_B, "new")]
    expect(replaceBookmarks(base, fresh).bookmarks?.[0]?.excerpt).toBe("new")
    const stripped = replaceBookmarks(base, undefined)
    expect(stripped.bookmarks).toBeUndefined()
    expect(stripped.version).toBe(1)
  })
})