import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"

function read(rel: string): string {
  return readFileSync(rel, "utf8")
}

describe("reading progress and shortcut markup", () => {
  it("pins the progress bar to the narration viewport and keeps the scroll ref", () => {
    const bar = read("components/game/reading-progress-bar.tsx")
    expect(bar).toMatch(/aria-hidden="true"/)
    expect(bar).toMatch(/h-0\.5/)
    expect(bar).toMatch(/pointer-events-none/)
    expect(bar).not.toMatch(/fixed/)

    const narration = read("components/hud/narration-panel.tsx")
    expect(narration).toMatch(/ReadingProgressBar/)
    expect(narration).toMatch(/computeReadingProgress/)
    expect(narration).toMatch(/data-slot="scroll-area-viewport"/)
    expect(narration).toMatch(/passive: true/)
    expect(narration).toMatch(/ScrollArea/)
    expect(narration).toMatch(/overflow-x-hidden/)
  })

  it("wires shortcuts without taking over ordinary typing", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/matchGameShortcut/)
    expect(board).toMatch(/⌘K Search/)
    expect(board).toMatch(/hidden md:inline-flex/)
    expect(board).toMatch(/isComposing/)
    expect(board).toMatch(/storySearchRequest/)

    const journal = read("components/hud/journal-panel.tsx")
    expect(journal).toMatch(/searchRequest/)
    expect(journal).toMatch(/data-story-search/)

    const search = read("components/game/transcript-search-panel.tsx")
    expect(search).toMatch(/data-story-search="true"/)
    expect(search).toMatch(/min-h-\[44px\]/)
    expect(search).toMatch(/text-base/)
    expect(read("lib/game/keyboard-shortcuts.ts")).not.toMatch(/addEventListener|preventDefault/)
  })
})