import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("pinned facts markup", () => {
  it("uses a 16px field and 44px controls inside the journal, on both shells", () => {
    const panel = read("components/hud/pinned-facts-panel.tsx")
    expect(panel).toMatch(/Pinned Facts/)
    expect(panel).toMatch(/min-h-\[44px\]/)
    expect(panel).toMatch(/text-base/)
    expect(panel).toMatch(/maxLength=\{160\}/)
    expect(panel).toMatch(/aria-label="Pinned fact"/)
    expect(panel).toMatch(/overflow-x-hidden/)
    expect(panel).toMatch(/break-words/)
    expect(panel).not.toMatch(/@\/components\/ui\/input/)
    expect(panel).not.toMatch(/whitespace-nowrap/)
    expect(panel).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    const journal = read("components/hud/journal-panel.tsx")
    expect(journal).toMatch(/PinnedFactsPanel/)
    expect(journal).toMatch(/grid-cols-4/)
    expect(journal).toMatch(/canEditPinnedFacts/)
    for (const rel of ["components/game/game-sidebar.tsx", "components/game/mobile-drawer-content.tsx"]) {
      const text = read(rel)
      expect(text).toMatch(/canEditPinnedFacts=\{isHost\}/)
      expect(text).toMatch(/onPinnedFactsChange/)
    }
    expect(read("components/game-board.tsx")).toMatch(/onPinnedFactsChange/)
    expect(read("lib/game/pinned-facts.ts")).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    expect(read("app/actions/pinned-facts-actions.ts")).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
  })
})