import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("reading comfort markup", () => {
  it("uses 44px segmented buttons and does not shrink inputs", () => {
    const comfort = read("components/hud/reading-comfort.tsx")
    expect(comfort).toMatch(/Reading comfort/)
    expect(comfort).toMatch(/min-h-11/)
    expect(comfort).toMatch(/aria-pressed/)
    expect(comfort).toMatch(/aria-label="Small narration text"/)
    expect(comfort).toMatch(/aria-label="Largest narration text"/)
    expect(comfort).toMatch(/Sound effects/)
    expect(comfort).toMatch(/unlockSfx/)
    expect(comfort).toMatch(/text-base/)
    expect(comfort).toMatch(/reader-ambience-volume/)
    expect(comfort).not.toMatch(/<textarea|<select/)
    expect(comfort).not.toMatch(/mature|nsfw|21\+/i)
  })

  it("mounts inside the settings sheet and styles only story prose", () => {
    const settings = read("components/hud/settings-panel.tsx")
    expect(settings).toMatch(/ReadingComfort/)
    expect(settings).toMatch(/aria-label="Game settings"/)
    const css = read("app/globals.css")
    expect(css).toMatch(/\.story-prose\[data-reader-size="sm"\][\s\S]*font-size:\s*1rem/)
    expect(css).toMatch(/\.story-prose\[data-reader-size="xl"\][\s\S]*font-size:\s*1\.3125rem/)
    expect(css).toMatch(/data-reader-leading="relaxed"/)
    const narration = read("components/hud/narration-panel.tsx")
    expect(narration).toMatch(/data-reader-size=\{prefs\.fontSize\}/)
    expect(narration).toMatch(/data-reader-leading=\{prefs\.lineComfort\}/)
    expect(narration).not.toMatch(/leading-\[1\.75\]/)
  })
})