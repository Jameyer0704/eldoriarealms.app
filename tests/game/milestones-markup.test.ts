import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("milestones markup", () => {
  it("scrolls trophies without a fixed bar and chimes from the board", () => {
    const strip = read("components/hud/milestones-strip.tsx")
    expect(strip).toMatch(/Trophies/)
    expect(strip).toMatch(/overflow-x-auto/)
    expect(strip).toMatch(/min-w-0/)
    expect(strip).toMatch(/min-h-11/)
    expect(strip).toMatch(/, locked/)
    expect(strip).toMatch(/, unlocked/)
    expect(strip).not.toMatch(/mature|nsfw|21\+|playSfx|playMilestoneSfx|position:\s*fixed/i)
    expect(strip).not.toMatch(/<img|CachedArtImage/)
    const sheet = read("components/hud/character-sheet.tsx")
    expect(sheet).toMatch(/MilestonesStrip/)
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/playMilestoneSfx\(prefs\.sfxEnabled\)/)
    expect(board).toMatch(/Trophy unlocked:/)
    expect(board).toMatch(/newlyUnlocked/)
    const seedAt = board.indexOf("seenMilestoneIds.current = new Set")
    const initGuard = board.indexOf("if (isInitializing) return")
    expect(initGuard).toBeGreaterThan(-1)
    expect(initGuard).toBeLessThan(seedAt)
  })
})