import fs from "node:fs"
import { describe, expect, it } from "vitest"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

function channel(value: number): number {
  const c = value / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

function luminance(hex: string): number {
  const raw = hex.replace("#", "")
  const r = Number.parseInt(raw.slice(0, 2), 16)
  const g = Number.parseInt(raw.slice(2, 4), 16)
  const b = Number.parseInt(raw.slice(4, 6), 16)
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

function contrast(foreground: string, background: string): number {
  const lighter = Math.max(luminance(foreground), luminance(background))
  const darker = Math.min(luminance(foreground), luminance(background))
  return (lighter + 0.05) / (darker + 0.05)
}

function token(css: string, name: string): string {
  const match = css.match(new RegExp(`${name}:\\s*(#[0-9A-Fa-f]{6})`))
  if (!match) throw new Error(`missing ${name}`)
  return match[1]
}

describe("Kai P0 scene controls and story loading", () => {
  it("paints Explore, Read, and Satchel with gold and parchment tokens at 4.5:1", () => {
    const globals = read("app/globals.css")
    const gold = token(globals, "--el-gold")
    const ink = token(globals, "--el-ink")
    const parchment = token(globals, "--el-parchment")
    const overlay = token(globals, "--el-overlay")
    expect(contrast(ink, gold)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(parchment, overlay)).toBeGreaterThanOrEqual(4.5)

    const explore = read("components/explore/explore.module.css")
    const toggle = explore.slice(explore.indexOf(".viewToggle {"), explore.indexOf(".sceneBand {"))
    expect(toggle).toMatch(/color:\s*var\(--el-parchment/)
    expect(toggle).toMatch(/background:\s*var\(--el-gold/)
    expect(toggle).toMatch(/color:\s*var\(--el-ink/)
    expect(toggle).not.toMatch(/color:\s*inherit/)

    const satchel = read("components/explore/inventory/explore-inventory.module.css")
    const button = satchel.slice(satchel.indexOf(".satchelButton {"), satchel.indexOf(".drawer {"))
    expect(button).toMatch(/color:\s*var\(--el-parchment/)
    expect(button).toMatch(/background:\s*var\(--el-overlay/)
    expect(button).not.toMatch(/color:\s*inherit/)
  })

  it("keeps the tablet scene controls clear of the 28rem story column", () => {
    const explore = read("components/explore/explore.module.css")
    const desktop = explore.slice(explore.indexOf("@media (min-width: 48rem)"))
    expect(desktop).toMatch(/\.exploreStage\s*\{[^}]*padding-right:\s*28rem/)
    expect(desktop).not.toMatch(/padding-right:\s*min\(28rem,\s*42vw\)/)
    const play = read("components/game/play.module.css")
    expect(play).toMatch(/\.worldChrome\s*\{[^}]*max-width:\s*28rem/)
  })

  it("scrolls the open story panel to the loading skeleton while narration is pending", () => {
    const board = read("components/game-board.tsx")
    const panel = read("components/hud/narration-panel.tsx")
    expect(panel).toMatch(/isLoading && <NarrationSkeleton/)
    expect(board).toMatch(/isLoading=\{turnBusy && !streamingNarration\}/)
    expect(board).toMatch(/turnBusy && !streamingNarration[\s\S]{0,180}scrollStoryLogToEnd\(logRoot\)/)
  })
})
