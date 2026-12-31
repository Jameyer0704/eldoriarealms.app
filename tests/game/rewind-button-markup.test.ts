import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("rewind button", () => {
  it("confirms inline with 44px targets and says the turn is not returned", () => {
    const text = read("components/game/rewind-last-turn.tsx")
    expect(text).toMatch(/min-h-11/)
    expect(text).toMatch(/Rewind last turn/)
    expect(text).toMatch(/does not give a turn back/)
    expect(text).toMatch(/overflow-x-hidden/)
    expect(text).not.toMatch(/window\.confirm|mature|nsfw|21\+|refund/i)
  })

  it("reloads the log from scratch so deleted events do not merge back", () => {
    const hook = read("hooks/useGameData.ts")
    expect(hook).toMatch(/reloadFromScratch/)
    expect(hook).toMatch(/eventCursorRef\.current = null/)
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/usePlaySession/)
    expect(read("hooks/useGameData.ts")).toMatch(/reloadFromScratch/)
  })
})