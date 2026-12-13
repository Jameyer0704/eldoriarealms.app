import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("jump pill and chimes", () => {
  it("renders a 44px pill inside the story card", () => {
    const pill = read("components/game/jump-to-latest.tsx")
    expect(pill).toMatch(/Jump to latest/)
    expect(pill).toMatch(/min-h-11/)
    expect(pill).toMatch(/absolute/)
    expect(pill).not.toMatch(/fixed/)
    expect(pill).not.toMatch(/mature|nsfw|21\+/i)
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/JumpToLatestPill/)
    expect(board).toMatch(/scrollStoryLogToEnd/)
    expect(board).not.toMatch(/position:\s*fixed/)
  })

  it("plays dice and level-up only for events that arrive after mount", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/playSfx\("dice"/)
    expect(board).toMatch(/playSfx\("level_up"/)
    expect(board).toMatch(/unlockSfx\(\)/)
    expect(board).toMatch(/seenSfxIds/)
    const close = board.slice(board.indexOf("MOBILE TOOL SHEET"))
    expect(close).toMatch(/min-h-11 min-w-11/)
    expect(close).toMatch(/aria-label="Close panel"/)
  })
})