import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("look A cinematic theme", () => {
  it("defines gilded BG3 tokens in styles/eldoria-theme.css", () => {
    const css = read("styles/eldoria-theme.css")
    expect(css).toMatch(/--eldoria-gold-hi:\s*#f5d896/i)
    expect(css).toMatch(/--eldoria-gold:\s*#c99a4b/i)
    expect(css).toMatch(/--eldoria-crimson:\s*#8f161b/i)
    expect(css).toMatch(/--eldoria-parchment:\s*#efe3c8/i)
    expect(css).toMatch(/Cinzel/)
    expect(css).toMatch(/Fraunces/)
    expect(css).toMatch(/Cormorant/)
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/)
  })

  it("loads Cinzel, Fraunces, and Cormorant from local files, not Google Fonts", () => {
    const fonts = read("components/story/story-fonts.ts")
    expect(fonts).toMatch(/next\/font\/local/)
    expect(fonts).not.toMatch(/next\/font\/google/)
    expect(fonts).toMatch(/Cinzel/)
    expect(fonts).toMatch(/Fraunces/)
    expect(fonts).toMatch(/Cormorant/)
    expect(fs.existsSync(path.join(process.cwd(), "public/fonts/Cinzel-Variable.ttf"))).toBe(true)
    expect(fs.existsSync(path.join(process.cwd(), "public/fonts/Fraunces-Variable.ttf"))).toBe(true)
    expect(fs.existsSync(path.join(process.cwd(), "public/fonts/CormorantGaramond-Variable.ttf"))).toBe(
      true,
    )
  })

  it("keeps HUD overlay from blocking the world except on panels", () => {
    const shell = read("components/shell/game-shell.module.css")
    const story = read("components/story/story.module.css")
    expect(shell).toMatch(/pointer-events:\s*none/)
    expect(shell).toMatch(/pointer-events:\s*auto/)
    expect(story).toMatch(/pointer-events:\s*none/)
    expect(story).toMatch(/pointer-events:\s*auto/)
  })

  it("uses a mobile dialogue bottom sheet with 44px tap targets", () => {
    const story = read("components/story/story.module.css")
    const composer = read("components/composer/composer.module.css")
    expect(story).toMatch(/390|max-width:\s*640px|max-width:\s*430px/)
    expect(story).toMatch(/min-height:\s*44px/)
    expect(composer).toMatch(/min-height:\s*44px|min-height:\s*48px/)
  })

  it("restyles map drawer chrome through theme tokens without editing map files", () => {
    const theme = read("styles/eldoria-theme.css")
    expect(theme).toMatch(/\[data-testid=["']map-drawer["']\]/)
    expect(theme).toMatch(/--map-gold/)
    expect(theme).toMatch(/--map-gold-bright/)
  })
})
