import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("Quiet Court design system", () => {
  it("loads Fraunces and Outfit and drops the old display pair", () => {
    const layout = read("app/layout.tsx")
    expect(layout).toMatch(/Fraunces/)
    expect(layout).toMatch(/Outfit/)
    expect(layout).toMatch(/--font-fraunces/)
    expect(layout).toMatch(/--font-outfit/)
    expect(layout).not.toMatch(/Cinzel|Crimson_Text|Crimson Text/)
    expect(layout).toMatch(/themeColor: "#1a1216"/)
    expect(layout).not.toMatch(/maximumScale|userScalable/)
  })

  it("sets the rose ink tokens in both :root and .dark", () => {
    const css = read("app/globals.css")
    const root = css.slice(css.indexOf(":root {"), css.indexOf(".dark {"))
    const dark = css.slice(css.indexOf(".dark {"), css.indexOf("@theme inline"))
    for (const block of [root, dark]) {
      expect(block).toMatch(/--background:\s*oklch\(0\.16 0\.02 15\)/)
      expect(block).toMatch(/--primary:\s*oklch\(0\.72 0\.09 15\)/)
      expect(block).toMatch(/--foreground:\s*oklch\(0\.96 0\.012 80\)/)
      expect(block).toMatch(/--radius:\s*1rem/)
    }
    expect(css).toMatch(/--font-sans:\s*var\(--font-outfit\)/)
    expect(css).toMatch(/--font-display:\s*var\(--font-fraunces\)/)
    expect(css).toMatch(/--ease-court:\s*cubic-bezier\(0\.22, 1, 0\.36, 1\)/)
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