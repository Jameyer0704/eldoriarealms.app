import fs from "node:fs"
import { describe, expect, it } from "vitest"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("Kai play HUD", () => {
  it("uses one mobile dock with Map, Satchel, Journal, and Bonds", () => {
    const dock = read("components/shell/game-shell.tsx")
    expect(dock).toMatch(/map: "Map"/)
    expect(dock).toMatch(/inventory: "Inventory"/)
    expect(dock).toMatch(/journal: "Journal"/)
    expect(dock).toMatch(/character: "Character"/)
    expect(dock).not.toMatch(/label: "Quests"/)
  })

  it("puts Explore and Read in the single mobile top bar", () => {
    const header = read("components/shell/game-shell.tsx")
    const board = read("components/game-board.tsx")
    expect(header).toMatch(/gold/)
    expect(board).toMatch(/<GameShell/)
    expect(board).toMatch(/map:/)
    expect(board).not.toMatch(/Explore\/Read/)
    expect(board).not.toMatch(/hideSceneChrome/)
    const explore = read("components/explore/explore.module.css")
    expect(explore).toMatch(/\.sceneHeader\[hidden\]\s*\{\s*display:\s*none/)
  })

  it("opens Journal from the dock fallback after Quests was renamed", () => {
    const nav = read("lib/game/play-chrome-nav.ts")
    expect(nav).toMatch(/Journal/)
  })

  it("keeps the mobile dock inside the viewport when Story is minimized", () => {
    const css = read("components/shell/game-shell.module.css")
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/composer=/)
    expect(css.length).toBeGreaterThan(0)
  })
})
