import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("player notes markup", () => {
  it("uses a 16px textarea and a 44px save control, owner only, on both shells", () => {
    const panel = read("components/hud/player-notes-panel.tsx")
    expect(panel).toMatch(/Your notes/)
    expect(panel).toMatch(/min-h-\[44px\]/)
    expect(panel).toMatch(/text-base/)
    expect(panel).toMatch(/maxLength=\{2000\}/)
    expect(panel).toMatch(/\/2000/)
    expect(panel).toMatch(/Saved/)
    expect(panel).toMatch(/aria-live="polite"/)
    expect(panel).toMatch(/overflow-x-hidden/)
    expect(panel).toMatch(/break-words/)
    expect(panel).not.toMatch(/@\/components\/ui\/(button|input|textarea)/)
    expect(panel).not.toMatch(/whitespace-nowrap/)
    expect(panel).not.toMatch(/useEffect/)
    expect(panel).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    const journal = read("components/hud/journal-panel.tsx")
    expect(journal).toMatch(/PlayerNotesPanel/)
    expect(journal).toMatch(/canEditPlayerNotes/)
    for (const rel of ["components/game/game-sidebar.tsx", "components/game/mobile-drawer-content.tsx"]) {
      expect(read(rel)).toMatch(/canEditPlayerNotes=\{isHost\}/)
    }
    expect(read("components/game-board.tsx")).toMatch(/applyFreshPlayerNotes/)
  })
})