import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("ambience markup", () => {
  it("puts the picker in reading comfort and keeps it off the story page", () => {
    const comfort = read("components/hud/reading-comfort.tsx")
    expect(comfort).toMatch(/Tavern Hearth/)
    expect(comfort).toMatch(/Gentle Rain/)
    expect(comfort).toMatch(/Ancient Forest Wind/)
    expect(comfort).toMatch(/Deep Cavern/)
    expect(comfort).toMatch(/type="range"/)
    expect(comfort).toMatch(/min=\{0\}/)
    expect(comfort).toMatch(/max=\{100\}/)
    expect(comfort).toMatch(/min-h-11/)
    expect(comfort).toMatch(/chooseScene/)
    expect(comfort).not.toMatch(/overflow-x-auto|whitespace-nowrap|min-w-\[640px\]/)
    expect(read("components/hud/narration-panel.tsx")).not.toMatch(/ambience|Ambience/)
    expect(read("components/game-board.tsx").match(/<AmbienceHost \/>/g)).toHaveLength(1)
  })

  it("does not start audio from an effect", () => {
    const hook = read("hooks/useAmbience.ts")
    expect(hook).toMatch(/retainAmbienceHost/)
    expect(hook).toMatch(/hydrateAmbiencePreference/)
    expect(hook).not.toMatch(/useEffect\(\(\) => \{\s*startAmbience/)
    const effect = hook.slice(hook.indexOf("useEffect(() => {"), hook.indexOf("const chooseScene"))
    expect(effect).not.toMatch(/startAmbience|audioCtor|\.resume\(/)
    expect(read("components/hud/ambience-host.tsx")).toMatch(/useAmbience/)
    expect(read("lib/game/reader-preferences.ts")).not.toMatch(/ambience/)
  })
})