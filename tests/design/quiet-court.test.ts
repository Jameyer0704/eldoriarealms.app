import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("Tidebound design system", () => {
  it("loads Cormorant Garamond, Plus Jakarta Sans, and JetBrains Mono", () => {
    const layout = read("app/layout.tsx")
    expect(layout).toMatch(/Cormorant_Garamond/)
    expect(layout).toMatch(/Plus_Jakarta_Sans/)
    expect(layout).toMatch(/JetBrains_Mono/)
    expect(layout).toMatch(/--font-cormorant/)
    expect(layout).toMatch(/--font-jakarta/)
    expect(layout).toMatch(/--font-jetbrains/)
    expect(layout).toMatch(/Cinzel/)
    expect(layout).toMatch(/Crimson_Text/)
    expect(layout).toMatch(/--font-cinzel/)
    expect(layout).toMatch(/--font-crimson/)
    expect(layout).toMatch(/display:\s*"swap"/)
    expect(layout).toMatch(/themeColor:\s*"#081929"/)
    expect(layout).not.toMatch(/maximumScale|userScalable/)
  })

  it("shares the tidebound palette across the root, dark surfaces and dialogs", () => {
    const css = read("app/globals.css")
    const palette = css.slice(css.indexOf(":root,"), css.indexOf("@theme inline"))
    expect(palette).toMatch(/:root,\s*\.dark\s*\{/)
    expect(palette).toContain("--background: var(--el-bg)")
    expect(palette).toContain("--primary: var(--el-gold)")
    expect(palette).toContain("--foreground: var(--el-text)")
    expect(palette).toContain("--radius: 0.875rem")
    expect(css).toMatch(/--font-sans:\s*var\(--font-jakarta\)/)
    expect(css).toMatch(/--font-display:\s*var\(--font-cormorant\)/)
    expect(css).toMatch(/--ease-court:\s*var\(--el-ease-out\)/)
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/)
    expect(css).toMatch(/font-size:\s*max\(16px, 1rem\)/)
    expect(css).toMatch(/\.game-composer/)
    expect(css).toMatch(/--ios-keyboard-offset/)
  })

  it("makes Button and Input 44px and 16px", () => {
    const button = read("components/ui/button.tsx")
    expect(button).not.toMatch(/whitespace-nowrap/)
    expect(button).toMatch(/text-base/)
    expect(button).toMatch(/min-h-11/)
    const input = read("components/ui/input.tsx")
    expect(input).not.toMatch(/md:text-sm/)
    expect(input).toMatch(/min-h-11/)
    expect(input).toMatch(/text-base/)
    const card = read("components/ui/card.tsx")
    expect(card).toMatch(/rounded-2xl/)
    expect(card).toMatch(/shadow-none/)
  })

  it("ships the four primitives with 44px targets and a 100dvh sheet", () => {
    const frame = read("components/ui/page-frame.tsx")
    expect(frame).toMatch(/100dvh/)
    expect(frame).toMatch(/safe-area-inset-top/)
    expect(frame).toMatch(/safe-area-inset-bottom/)
    expect(frame).toMatch(/overflow-x-hidden/)
    expect(frame).toMatch(/max-w-5xl/)
    expect(frame).toMatch(/max-w-xl/)

    const action = read("components/ui/primary-action.tsx")
    expect(action).toMatch(/min-h-11/)
    expect(action).toMatch(/text-base/)
    expect(action).not.toMatch(/whitespace-nowrap|md:text-sm|Button/)

    const link = read("components/ui/quiet-link.tsx")
    expect(link).toMatch(/min-h-11/)

    const sheet = read("components/ui/disclosure-sheet.tsx")
    expect(sheet).toMatch(/100dvh/)
    expect(sheet).toMatch(/side="bottom"/)
    expect(sheet).toMatch(/SheetTitle/)
    expect(sheet).not.toMatch(/mature|nsfw|erotica|18\+|21\+/i)
  })

  it("wraps the public shells in PageFrame and keeps a single primary action", () => {
    const shell = read("components/marketing/public-shell.tsx")
    expect(shell).toMatch(/PageFrame/)
    expect(shell).toMatch(/PrimaryAction/)
    const lobby = read("components/game-lobby.tsx")
    expect(lobby).toMatch(/DisclosureSheet/)
    const board = read("components/game-board.tsx")
    expect(board).not.toMatch(/<FirstGameTutorialBanner/)
    expect(board.indexOf("<SaveStoryBanner")).toBeGreaterThan(-1)
    expect(board.indexOf("<SaveStoryBanner")).toBeLessThan(board.indexOf("<ChapterRecapBanner"))
  })
})