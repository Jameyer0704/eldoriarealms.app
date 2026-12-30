import fs from "node:fs"
import { describe, expect, it } from "vitest"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("Kai play HUD", () => {
  it("uses one mobile dock with Map, Satchel, Journal, and Bonds", () => {
    const dock = read("components/game/play-bottom-dock.tsx")
    expect(dock).toMatch(/label: "Play"/)
    expect(dock).toMatch(/label: "Map"/)
    expect(dock).toMatch(/label: "Satchel"/)
    expect(dock).toMatch(/label: "Journal"/)
    expect(dock).toMatch(/label: "Bonds"/)
    expect(dock).not.toMatch(/label: "Quests"/)
    expect(dock).not.toMatch(/label: "Bag"/)
    expect(dock).not.toMatch(/label: "Hero"/)
    expect(dock).toMatch(/tab: "story", journalTab: "quests"/)
    expect(dock).toMatch(/tab: "bonds"/)
    expect(dock).toMatch(/tab: "inventory"/)
  })

  it("puts Explore and Read in the single mobile top bar", () => {
    const header = read("components/game/game-header.tsx")
    const board = read("components/game-board.tsx")
    const stage = read("components/explore/explore-stage.tsx")
    expect(header).toMatch(/Explore/)
    expect(header).toMatch(/Read/)
    expect(header).toMatch(/gold/)
    expect(header).toMatch(/#7FD1C8/)
    const status = header.slice(header.indexOf('aria-label="Hit points"'), header.indexOf("</header>"))
    expect(status.indexOf("{placeName}")).toBeGreaterThan(-1)
    expect(status.indexOf("{placeName}")).toBeLessThan(status.indexOf(" HP"))
    expect(header).not.toMatch(/whitespace-nowrap/)
    expect(board).toMatch(/sceneView=/)
    expect(board).toMatch(/hideSceneChrome/)
    expect(board).toMatch(/play-bonds/)
    expect(board).toMatch(/onOpenMap=\{\(\) => \{[\s\S]*setLeftSidebarOpen\(false\)/)
    expect(board).toMatch(/onOpenBonds=\{\(\) => \{[\s\S]*setRightPanelContent\(null\)/)
    expect(stage).toMatch(/hideSceneChrome/)
    const explore = read("components/explore/explore.module.css")
    expect(explore).toMatch(/\.sceneHeader\[hidden\]\s*\{\s*display:\s*none/)
  })

  it("opens Journal from the dock fallback after Quests was renamed", () => {
    const nav = read("lib/game/play-chrome-nav.ts")
    expect(nav).toMatch(/Journal/)
  })

  it("keeps the mobile dock inside the viewport when Story is minimized", () => {
    const css = read("components/game/play.module.css")
    const board = read("components/game-board.tsx")
    expect(css).toMatch(/\.composerWithDock\s*\{[^}]*flex-shrink:\s*1/)
    expect(board).toMatch(/composerWithDock/)
    expect(board).toMatch(/shrink md:shrink-0|max-md:shrink/)
  })
})
