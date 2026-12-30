import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("play UI review regressions", () => {
  it("keeps scene choices above the composer and outside Options", () => {
    const board = read("components/game-board.tsx")
    const tray = board.indexOf('id="move-options"')
    const buttons = board.indexOf("{(!journey || journey === currentLocation) && actionButtons}")
    expect(buttons).toBeGreaterThan(-1)
    expect(tray).toBeGreaterThan(buttons)
    expect(board.indexOf("<ApproachPills")).toBeLessThan(buttons)
    expect(board.indexOf("<QuickGlanceStrip")).toBeLessThan(buttons)
    expect(board).toMatch(/choices=\{\[\.\.\.suggestions\]\}/)
    expect(board).toMatch(/onChoiceSelect=/)
  })

  it("uses one choice column under 768px and keeps the composer write row sticky", () => {
    const css = read("components/game/play.module.css")
    expect(css).toMatch(/\.moves \{[\s\S]*grid-template-columns:\s*minmax\(0,\s*1fr\)/)
    expect(css).toMatch(/@media \(min-width: 48rem\) \{\s*\.moves \{\s*grid-template-columns:\s*repeat\(3/)
    expect(css).not.toMatch(/max-height:\s*15dvh/)
    expect(css).toMatch(/\.composer \.write \{[\s\S]*position:\s*sticky/)
  })

  it("peeks the latest collapsed story beat without hiding it from assistive tech", () => {
    const sheet = read("components/game/play-narration-sheet.tsx")
    expect(sheet).toMatch(/narrationSheetPeekLog/)
    expect(sheet).not.toMatch(/aria-hidden=\{!expanded\}/)
    expect(sheet).not.toMatch(/max-h-0 opacity-0/)
    const css = read("components/game/play.module.css")
    expect(css).toMatch(/max-height:\s*6\.5rem/)
    expect(css).toMatch(/-webkit-line-clamp:\s*3/)
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/showLatestScene\(logRoot\)/)
  })

  it("clears the cookie banner without changing banner copy", () => {
    const css = read("components/game/play.module.css")
    expect(css).toMatch(/padding-bottom:\s*var\(--eldoria-cookie-banner-height,\s*0px\)/)
    const banner = read("components/legal/cookie-banner.tsx")
    expect(banner).toMatch(/Essential cookies keep you signed in/)
  })

  it("hides the mobile dock from 768px up", () => {
    const css = read("components/game/play.module.css")
    expect(css).toMatch(/@media \(min-width: 48rem\) \{\s*\.bottomDock \{\s*display:\s*none/)
  })

  it("hides duplicate header Map and Quests on mobile and fills the desktop story rail", () => {
    const header = read("components/game/game-header.tsx")
    expect(header).toMatch(/aria-label="Map"[\s\S]*hidden md:inline-flex/)
    expect(header).toMatch(/aria-label="Journal"[\s\S]*hidden md:inline-flex/)
    expect(header).toMatch(/mastheadBar/)
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/PlayStoryRail/)
    expect(board).toMatch(/quest=\{quickGlance\.quest\}/)
    const rail = read("components/game/play-story-rail.tsx")
    expect(rail).toMatch(/Current quest/)
    expect(rail).toMatch(/hidden .*md:flex/)
  })
})
