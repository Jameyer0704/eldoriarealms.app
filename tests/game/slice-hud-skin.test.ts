import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

const SKIN_DIR = "public/play/slice-hud-v2"
const SHIPPED = [
  "choice-button-default-9slice.png",
  "choice-button-pressed-9slice.png",
  "choice-button-primary-9slice.png",
  "dialogue-frame-9slice.png",
] as const
const MAX_BYTES = 250 * 1024

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("slice-hud-v2 play skin", () => {
  it("ships only the choice and narration slices, each under 250 KB, with UNKNOWN rights", () => {
    const provenance = read(path.join(SKIN_DIR, "PROVENANCE.md"))
    expect(provenance).toMatch(/AI-assisted/)
    expect(provenance).toMatch(/Rights:\*\*\s*\*\*UNKNOWN\.\*\*/)
    expect(provenance).toMatch(/not yet confirmed/)

    for (const name of SHIPPED) {
      const file = path.join(SKIN_DIR, name)
      expect(fs.existsSync(file), file).toBe(true)
      expect(fs.statSync(file).size, name).toBeLessThan(MAX_BYTES)
      expect(provenance).toContain(name)
    }

    const shipped = fs.readdirSync(SKIN_DIR).filter((name) => name.endsWith(".png"))
    expect(shipped.sort()).toEqual([...SHIPPED].sort())
  })

  it("skins play choice buttons and the narration frame with 9-slice art", () => {
    const css = read("components/game/play.module.css")
    expect(css).toContain('/play/slice-hud-v2/choice-button-default-9slice.png')
    expect(css).toContain('/play/slice-hud-v2/choice-button-pressed-9slice.png')
    expect(css).toContain('/play/slice-hud-v2/choice-button-primary-9slice.png')
    expect(css).toContain('/play/slice-hud-v2/dialogue-frame-9slice.png')
    expect(css).toMatch(/border-image:[^;]*choice-button-default-9slice\.png[^;]*fill/)
    expect(css).toMatch(/border-image:[^;]*dialogue-frame-9slice\.png[^;]*fill/)
    expect(css).toMatch(/\.moves button[\s\S]*min-height:\s*44px/)
    expect(css).toMatch(/\[aria-label="Story choices"\][\s\S]*min-height:\s*44px|min-height:\s*52px/)
    expect(css).toMatch(/dialogue-glass-frame/)
  })

  it("keeps choice labels light on the navy slices", () => {
    const css = read("components/game/play.module.css")
    const skin = css.slice(css.indexOf("/* slice-hud-v2"))
    expect(skin.length).toBeGreaterThan(40)
    expect(skin).toMatch(/color:\s*#fff4dc/)
    expect(skin).not.toMatch(/color:\s*#081929/)
    expect(skin).toMatch(/\.moves button[\s\S]*min-height:\s*(44|48)px/)
  })
})
