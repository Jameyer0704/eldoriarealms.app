import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { encodeNarrationMessage } from "@/lib/game/dm-choices"
import { storyChapterNumber } from "@/lib/game/chapter-timeline"
import {
  STORYBOOK_WORDS_PER_MINUTE,
  buildStorybook,
  countWords,
  formatStorybookProse,
  readingMinutes,
} from "@/lib/game/storybook-reader"

describe("story chapter number", () => {
  it("matches the timeline buckets", () => {
    expect(storyChapterNumber(0)).toBe(1)
    expect(storyChapterNumber(1)).toBe(1)
    expect(storyChapterNumber(10)).toBe(1)
    expect(storyChapterNumber(11)).toBe(2)
    expect(storyChapterNumber(Number.NaN)).toBe(1)
    expect(STORYBOOK_WORDS_PER_MINUTE).toBe(200)
  })
})

describe("storybook prose", () => {
  it("counts words and rounds reading time up to a minute", () => {
    expect(countWords("  ")).toBe(0)
    expect(countWords("one two  three")).toBe(3)
    expect(readingMinutes(0)).toBe(0)
    expect(readingMinutes(1)).toBe(1)
    expect(readingMinutes(200)).toBe(1)
    expect(readingMinutes(201)).toBe(2)
  })

  it("drops the choice suffix and debug tokens", () => {
    const encoded = encodeNarrationMessage("Rain on the windows.", ["Check the yard"])
    expect(formatStorybookProse(encoded, "narration")).toBe("Rain on the windows.")
    expect(formatStorybookProse("Mira: I check the yard.", "action")).toBe("Mira: I check the yard.")
    expect(formatStorybookProse("  ", "action")).toBeNull()
    expect(formatStorybookProse("STORY_INIT_LOCK", "action")).toBeNull()
    expect(formatStorybookProse("see playerNotes now", "narration")).toBeNull()
  })
})

describe("buildStorybook", () => {
  it("groups the worked example and skips notes, system rows, and dice", () => {
    const secret = "SECRET-NOTE-ZEPHYR"
    const book = buildStorybook({
      title: "  The Briarwood Mystery  ",
      messages: [
        { id: "n0", eventType: "narration", message: "Once" },
        ...Array.from({ length: 10 }, (_, i) => ({
          id: `a${i}`,
          eventType: "player_action",
          message: `a${i + 1}`,
        })),
        { id: "sys", eventType: "system", message: `STORY_INIT_LOCK ${secret}` },
        { id: "dice", eventType: "dice_roll", message: "d20=19" },
        {
          id: "bridge",
          eventType: "narration",
          message: encodeNarrationMessage("Bridge", ["Sit down"]),
        },
        { id: "blank", eventType: "player_action", message: "   " },
        { id: "after", eventType: "narration", message: "After" },
        { id: "combat", eventType: "combat", message: "The bandit swings." },
      ],
    })
    expect(book.title).toBe("The Briarwood Mystery")
    expect(book.chapters.map((chapter) => chapter.number)).toEqual([1, 2])
    expect(book.chapters[0]?.title).toBe("Chapter 1")
    expect(book.chapters[0]?.entries.map((entry) => entry.text)).toEqual([
      "Once",
      "a1",
      "a2",
      "a3",
      "a4",
      "a5",
      "a6",
      "a7",
      "a8",
      "a9",
      "a10",
      "Bridge",
    ])
    expect(book.chapters[1]?.entries.map((entry) => entry.text)).toEqual(["After"])
    expect(book.chapters[0]?.entries[0]).toMatchObject({ id: "n0", kind: "narration" })
    expect(book.chapters[0]?.entries[1]).toMatchObject({ id: "a0", kind: "action" })
    const blob = JSON.stringify(book)
    expect(blob).not.toContain(secret)
    expect(blob).not.toContain("__choices__")
    expect(blob).not.toContain("Sit down")
    expect(blob).not.toContain("d20=19")
    expect(blob).not.toContain("bandit")
    expect(book.wordCount).toBe(13)
    expect(book.readingMinutes).toBe(1)
    expect(book.chapters[0]?.wordCount).toBe(12)
    expect(book.chapters[1]?.wordCount).toBe(1)
  })

  it("keeps the last 400 messages and ignores a duplicate id", () => {
    const messages = Array.from({ length: 401 }, (_, i) => ({
      id: `n${i}`,
      eventType: "narration",
      message: `Word${i}`,
    }))
    const book = buildStorybook({ title: "", messages })
    expect(book.title).toBe("Eldoria")
    expect(book.chapters).toHaveLength(1)
    expect(book.chapters[0]?.entries).toHaveLength(400)
    expect(book.chapters[0]?.entries[0]?.text).toBe("Word1")
    expect(book.chapters[0]?.entries.at(-1)?.text).toBe("Word400")
    expect(JSON.stringify(book)).not.toContain("Word0")
    const duplicated = buildStorybook({
      title: "X",
      messages: [
        { id: "a", eventType: "narration", message: "Alpha" },
        { id: "a", eventType: "narration", message: "IGNORED" },
      ],
    })
    expect(duplicated.chapters[0]?.entries.map((entry) => entry.text)).toEqual(["Alpha"])
    expect(buildStorybook({ title: "X", messages: null }).chapters).toEqual([])
  })

  it("does not know about private notes", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "lib/game/storybook-reader.ts"), "utf8")
    expect(src).not.toMatch(/playerNotes|StoryMemory|story_memory/)
    expect(src).toMatch(/storyChapterNumber/)
    expect(src).toMatch(/CHAPTER_SCAN_CAP/)
  })
})