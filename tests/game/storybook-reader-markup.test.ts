import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("storybook reader markup", () => {
  it("opens one 100dvh sheet from the journal and the export stack", () => {
    const journal = read("components/hud/journal-panel.tsx")
    const sheet = read("components/hud/character-sheet.tsx")
    const board = read("components/game-board.tsx")
    const modal = read("components/hud/storybook-reader-modal.tsx")
    expect(journal).toMatch(/Read as Book/)
    expect(journal).toMatch(/onOpenStorybook/)
    expect(journal).not.toMatch(/StorybookReaderModal/)
    expect(sheet).toMatch(/Read as Book/)
    expect(sheet.indexOf("Download HTML Book")).toBeLessThan(sheet.indexOf("Read as Book"))
    expect(sheet.indexOf("Read as Book")).toBeLessThan(sheet.indexOf("<HeroCardShare"))
    expect(board.match(/<StorybookReaderModal/g)).toHaveLength(1)
    expect(board.match(/onOpenStorybook=/g)?.length).toBeGreaterThanOrEqual(2)
    expect(read("components/game/game-sidebar.tsx")).toMatch(/onOpenStorybook=/)
    expect(read("components/game/mobile-drawer-content.tsx")).toMatch(/onOpenStorybook=/)
    expect(modal).toMatch(/h-\[100dvh\]/)
    expect(modal).toMatch(/max-h-\[100dvh\]/)
    expect(modal).toMatch(/id="storybook-print"/)
    expect(modal).toMatch(/window\.print\(\)/)
    expect(modal).toMatch(/Print \/ Save PDF/)
    expect(modal).toMatch(/data-storybook-face/)
    expect(modal).toMatch(/data-storybook-size/)
    expect(modal).toMatch(/storybook-chapter-/)
    expect(modal).toMatch(/storybook-no-print/)
    expect(modal).toMatch(/min-h-11/)
    expect(modal).not.toMatch(/playerNotes|StoryMemory/)
    expect(modal).not.toMatch(/whitespace-nowrap|min-w-\[640px\]|overflow-x-auto/)
  })

  it("prints only the open book, in black serif on white", () => {
    const css = read("app/globals.css")
    const printAt = css.indexOf("@media print")
    expect(printAt).toBeGreaterThan(0)
    const print = css.slice(printAt)
    expect(print).toMatch(/body:has\(#storybook-print\)/)
    expect(print).toMatch(/visibility:\s*hidden/)
    expect(print).toMatch(/#storybook-print/)
    expect(print).toMatch(/background:\s*#fff !important/)
    expect(print).toMatch(/color:\s*#111 !important/)
    expect(print).toMatch(/Georgia/)
    expect(print).toMatch(/\.storybook-no-print/)
    expect(print).toMatch(/display:\s*none !important/)
    expect(print).toMatch(/\[data-slot="sheet-content"\]/)
    expect(print).toMatch(/position:\s*static !important/)
    expect(print).toMatch(/overflow:\s*visible !important/)
    expect(css.slice(0, printAt)).not.toMatch(/visibility:\s*hidden/)
  })
})