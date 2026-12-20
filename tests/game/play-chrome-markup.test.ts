import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("play chrome at phone width", () => {
  it("exposes one-tap Map and Quests in the header", () => {
    const header = read("components/game/game-header.tsx")
    expect(header).toMatch(/aria-label="Map"/)
    expect(header).toMatch(/aria-label="Journal"/)
    expect(header).toMatch(/hidden md:inline-flex/)
    expect(header).toMatch(/min-h-11 min-w-11/)
    expect(header).toMatch(/openPlayChromeNav/)
    const dock = read("components/game/play-bottom-dock.tsx")
    expect(dock).toMatch(/label: "Journal"/)
    expect(dock).toMatch(/registerPlayChromeMobileNav/)
  })

  it("stacks the tale name under the controls", () => {
    const header = read("components/game/game-header.tsx")
    expect(header).toMatch(/mastheadBar/)
    expect(header).toMatch(/aria-label="Hit points"/)
    const css = read("components/game/play.module.css")
    expect(css).toMatch(/grid-template-areas:\s*"status title actions"/)
    expect(css).toMatch(/"status actions"\s*"title title"/)
    expect(header).not.toMatch(/<h1[^>]*truncate/)
    expect(header).not.toMatch(/whitespace-nowrap/)
    const h1 = header.slice(header.indexOf("<h1"), header.indexOf("</h1>"))
    expect(h1).toMatch(/break-words/)
    expect(h1).not.toMatch(/truncate/)
    const beforeH1 = header.slice(0, header.indexOf("<h1"))
    expect(beforeH1).toMatch(/aria-label="Hit points"/)
  })

  it("wraps the five approach chips", () => {
    const pills = read("components/game/approach-pills.tsx")
    expect(pills).toMatch(/flex flex-wrap/)
    expect(pills).toMatch(/min-h-11/)
    expect(pills).toMatch(/text-base/)
    expect(pills).not.toMatch(/overflow-x-auto/)
    expect(pills).not.toMatch(/shrink-0/)
    expect(pills).not.toMatch(/whitespace-nowrap/)
    for (const label of ["Bold", "Charming", "Cautious", "Tender", "Witty"]) {
      expect(pills).toContain(label)
    }
  })

  it("labels the harbor map toolbar button Map", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/<Map aria-hidden className="size-4" \/> Map<\/button>/)
    expect(board).not.toMatch(/<Map aria-hidden className="size-4" \/> Quest<\/button>/)
  })
})