import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"

function read(rel: string): string {
  return readFileSync(rel, "utf8")
}

describe("chapter timeline markup", () => {
  it("keeps chapter jumps on 44px buttons wired to the existing handler", () => {
    const view = read("components/hud/chapter-timeline.tsx")
    expect(view).toMatch(/min-h-\[44px\]/)
    expect(view).toMatch(/text-base/)
    expect(view).toMatch(/type="button"/)
    expect(view).toMatch(/onJumpToMessage\?\.\(messageId\)/)
    expect(view).toMatch(/break-words/)
    expect(view).toMatch(/overflow-x-hidden/)
    expect(view).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)

    const journal = read("components/hud/journal-panel.tsx")
    expect(journal).toMatch(/ChapterTimeline/)
    expect(journal).toMatch(/buildChapterTimeline/)
    expect(journal).toMatch(/grid-cols-4/)
    expect(journal).toMatch(/Chapters/)
    expect(journal).toMatch(/min-h-\[44px\]/)
    expect(journal).not.toMatch(/whitespace-nowrap/)

    const board = read("components/game-board.tsx")
    expect(board).toMatch(/timelineMessages/)
    expect(board).toMatch(/onJumpToMessage=\{jumpToTranscriptMessage\}/)
    expect(read("lib/game/chapter-timeline.ts")).not.toMatch(/generateText|from "@\/lib\/db"|story_memory/)
  })
})