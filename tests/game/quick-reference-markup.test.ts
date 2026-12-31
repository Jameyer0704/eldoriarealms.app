import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("quick reference markup", () => {
  it("opens a 100dvh sheet from the header and the mobile tools tab", () => {
    const modal = read("components/hud/quick-reference-modal.tsx")
    expect(modal).toMatch(/How to play/)
    expect(modal).toMatch(/QUICK_REFERENCE/)
    expect(modal).toMatch(/max-h-\[100dvh\]/)
    expect(modal).toMatch(/overflow-x-hidden/)
    expect(modal).toMatch(/overflow-y-auto/)
    expect(modal).toMatch(/min-h-11/)
    expect(modal).toMatch(/Close/)
    expect(modal).toMatch(/break-words/)
    expect(modal).not.toMatch(/whitespace-nowrap|min-w-\[640px\]|mature|adult|nsfw|18\+|21\+/i)

    const header = read("components/game/game-header.tsx")
    expect(header).toMatch(/aria-label="Guide"/)
    expect(header).toMatch(/min-h-11 min-w-11/)
    expect(header).toMatch(/onOpenGuide/)

    const drawer = read("components/game/mobile-drawer-content.tsx")
    expect(drawer).toMatch(/>\s*Guide\s*<\/button>/)
    expect(drawer).toMatch(/onOpenGuide/)
    expect(drawer).toMatch(/min-h-11/)

    const board = read("components/game-board.tsx")
    expect(board).toMatch(/help=/)
    expect(read("components/shell/game-shell.tsx")).toMatch(/CircleHelp|How a turn works|help/)
  })
})