import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("game shell layout contract", () => {
  const css = read("components/shell/game-shell.module.css")
  const page = read("app/dev/shell/page.tsx")

  it("floats cinematic HUD panels over a full-bleed stage", () => {
    expect(css).toMatch(/pointer-events:\s*none/)
    expect(css).toMatch(/pointer-events:\s*auto/)
    expect(css).toMatch(/position:\s*absolute/)
    expect(css).toMatch(/--shell-stage-banner:\s*30dvh/)
    expect(css).toMatch(/inset:\s*0/)
  })

  it("stacks dialogue above drawers and keeps help under the header", () => {
    expect(css).toMatch(/--shell-z-help:\s*15/)
    expect(css).toMatch(/--shell-z-header:\s*20/)
    expect(css).toMatch(/--shell-z-drawer:\s*41/)
    expect(css).toMatch(/--shell-z-dialogue:\s*60/)
    expect(css).toMatch(/--shell-help-top/)
  })

  it("handles visualViewport keyboard inset, safe area, and phone landscape", () => {
    expect(css).toMatch(/--shell-vv-height/)
    expect(css).toMatch(/data-keyboard="open"/)
    expect(css).toMatch(/safe-area-inset-bottom/)
    expect(css).toMatch(/orientation:\s*landscape/)
    const hook = read("components/shell/use-game-shell-viewport.ts")
    expect(hook).toMatch(/visualViewport/)
  })

  it("gates the demo route to non-production and noindexes it", () => {
    expect(page).toMatch(/NODE_ENV === "production"/)
    expect(page).toMatch(/notFound\(\)/)
    expect(page).toMatch(/index:\s*false/)
  })
})
