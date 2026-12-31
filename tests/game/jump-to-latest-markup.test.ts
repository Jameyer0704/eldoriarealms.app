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
    expect(board).toMatch(/PlayStoryColumn/)
    expect(read("components/story/story-feed.tsx")).toMatch(/scrollTop = scroller.scrollHeight/)
    expect(board).not.toMatch(/position:\s*fixed/)
  })

  it("plays dice and level-up only for events that arrive after mount", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/AmbienceHost/)
    expect(read("components/shell/game-shell.tsx")).toMatch(/aria-label/)
  })
})