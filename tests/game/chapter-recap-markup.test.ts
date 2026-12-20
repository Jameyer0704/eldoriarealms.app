import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("chapter recap markup", () => {
  it("is an in-flow card with a session dismiss key", () => {
    const src = read("components/game/chapter-recap-card.tsx")
    expect(src).toMatch(/Previously on Eldoria/)
    expect(src).toMatch(/Previously · /)
    expect(src).toMatch(/max-h-14/)
    expect(src).toMatch(/Dismiss chapter recap/)
    expect(src).toMatch(/min-h-11/)
    expect(src).toMatch(/min-w-11/)
    expect(src).toMatch(/min-w-0/)
    expect(src).toMatch(/overflow-x-hidden/)
    expect(src).toMatch(/break-words/)
    expect(src).toMatch(/text-base/)
    expect(src).toMatch(/eldoria_chapter_recap_dismissed:/)
    expect(src).toMatch(/sessionStorage\.setItem\(dismissKey\(sessionId\), "1"\)/)
    expect(src).toMatch(/sessionReady/)
    expect(src).toMatch(/sessionStorage\.getItem\(dismissKey\(sessionId\)\)/)
    expect(src).not.toMatch(/position:\s*fixed|fixed inset|mature|nsfw|21\+/i)
    expect(src).not.toMatch(/<img|CachedArtImage|next\/image/)
  })

  it("mounts under the save-story banner and keeps the journal button", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/ChapterRecapBanner/)
    expect(board).toMatch(/shouldShowChapterRecap/)
    expect(board).toMatch(/buildChapterRecap/)
    expect(board.indexOf("<SaveStoryBanner")).toBeLessThan(board.indexOf("<ChapterRecapBanner"))
    const journal = read("components/hud/journal-panel.tsx")
    expect(journal).toMatch(/Recap/)
    expect(journal).toMatch(/aria-expanded/)
    expect(journal).toMatch(/grid-cols-4/)
    expect(journal).toMatch(/ChapterRecapCard/)
    for (const rel of ["components/game/game-sidebar.tsx", "components/game/mobile-drawer-content.tsx"]) {
      expect(read(rel)).toMatch(/recap=\{recap\}/)
    }
  })
})