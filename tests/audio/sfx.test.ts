import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { playDiceSfx, playMilestoneSfx, playSfx, sfxRecipe, type SfxKind } from "@/lib/audio/sfx"

const KINDS: SfxKind[] = ["dice", "level_up", "bookmark", "milestone"]

describe("sfx recipes", () => {
  it("keeps every chime short and quiet", () => {
    for (const kind of KINDS) {
      const steps = sfxRecipe(kind)
      expect(steps.length).toBeGreaterThan(0)
      expect(steps.length).toBeLessThanOrEqual(4)
      for (const step of steps) {
        expect(step.gain).toBeLessThanOrEqual(0.05)
        expect(step.gain).toBeGreaterThan(0)
        expect(step.dur).toBeLessThanOrEqual(0.2)
        expect(step.freq).toBeGreaterThan(200)
        expect(step.freq).toBeLessThan(2000)
      }
      const end = Math.max(...steps.map((step) => step.start + step.dur))
      expect(end).toBeLessThan(0.5)
    }
  })

  it("no-ops when sound is off or there is no window", () => {
    expect(playDiceSfx(false)).toBe("muted")
    expect(playMilestoneSfx(false)).toBe("muted")
    expect(playSfx("dice", false)).toBe("muted")
    expect(playSfx("bookmark", true)).toBe("unavailable")
  })

  it("does not fetch an audio file", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "lib/audio/sfx.ts"), "utf8")
    expect(src).not.toMatch(/\.mp3|\.wav|\.ogg|fetch\(|new Audio\(/)
    expect(src).not.toMatch(/mature|nsfw|21\+/i)
  })
})