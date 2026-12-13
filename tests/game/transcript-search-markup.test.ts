import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"

function read(rel: string): string {
  return readFileSync(rel, "utf8")
}

describe("transcript search markup", () => {
  it("keeps search tappable and free of html injection", () => {
    const panel = read("components/game/transcript-search-panel.tsx")
    expect(panel).toMatch(/type="text"/)
    expect(panel).toMatch(/text-base/)
    expect(panel).toMatch(/min-h-\[44px\]/)
    expect(panel).toMatch(/aria-label="Search story"/)
    expect(panel).toMatch(/aria-label="Clear search"/)
    expect(panel).toMatch(/All/)
    expect(panel).toMatch(/Narration/)
    expect(panel).toMatch(/My Actions/)
    expect(panel).toMatch(/Dice Rolls/)
    expect(panel).toMatch(/Bookmarked/)
    expect(panel).toMatch(/flex-wrap/)
    expect(panel).toMatch(/overflow-x-hidden/)
    expect(panel).toMatch(/break-words/)
    expect(panel).not.toMatch(/dangerouslySetInnerHTML|md:text-sm|from "@\/components\/ui\/input"/)
    expect(panel).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    expect(read("lib/game/transcript-search.ts")).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)

    const journal = read("components/hud/journal-panel.tsx")
    expect(journal).toMatch(/grid-cols-4/)
    expect(journal).toMatch(/Search/)
    expect(journal).toMatch(/TranscriptSearchPanel/)
    expect(journal).toMatch(/min-h-\[44px\]/)

    const narration = read("components/hud/narration-panel.tsx")
    expect(narration).toMatch(/data-message-id=\{event\.id\}/)
    expect(narration).toMatch(/story-message-\$\{event\.id\}/)
    expect(narration).toMatch(/ring-2 ring-primary\/60/)

    const board = read("components/game-board.tsx")
    expect(board).toMatch(/scrollIntoView\(\{ behavior: reduce \? "auto" : "smooth", block: "center" \}\)/)
    expect(board).toMatch(/TRANSCRIPT_HIGHLIGHT_MS/)
    expect(board).toMatch(/returnFocusToComposer\.current = false/)
    expect(board).toMatch(/onJumpToMessage=\{jumpToTranscriptMessage\}/)
    const fn = board.match(
      /const prefillCompanionPrompt = useCallback\(\(prompt: string\) => \{[\s\S]*?\}, \[\]\)/,
    )
    expect(fn?.[0]).toMatch(/setPlayerAction\(prompt\)/)
    expect(fn?.[0]).not.toMatch(/handleSendAction|streamTurn|fetch\(/)
  })
})