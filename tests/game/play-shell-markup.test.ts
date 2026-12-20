import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("play shell batch 1", () => {
  it("exposes a world slot for WorldView2D integration", () => {
    const stage = read("components/game/play-world-stage.tsx")
    expect(stage).toMatch(/data-testid="play-world-stage"/)
    expect(stage).toMatch(/data-testid="play-world-slot"/)
    expect(stage).toMatch(/worldView \?\? world/)
  })

  it("mounts explore through the world stage without editing explore internals", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/<PlayWorldStage/)
    expect(board).toMatch(/world=\{worldViewport\}/)
    expect(board).not.toMatch(/play\.exploreStage/)
  })

  it("provides bottom dock and narration sheet test ids", () => {
    expect(read("components/game/play-bottom-dock.tsx")).toMatch(/data-testid="play-bottom-dock"/)
    expect(read("components/game/play-narration-sheet.tsx")).toMatch(/data-testid="play-narration-sheet"/)
  })
})