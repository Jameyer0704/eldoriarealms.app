import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("read aloud markup", () => {
  it("hides the control when speech is missing and never calls server tts", () => {
    const button = read("components/hud/read-aloud-button.tsx")
    expect(button).toMatch(/min-h-\[44px\]/)
    expect(button).toMatch(/text-base/)
    expect(button).toMatch(/type="button"/)
    expect(button).toMatch(/Read aloud/)
    expect(button).toMatch(/Stop reading/)
    expect(button).toMatch(/if \(!supported\) return null/)
    expect(button).toMatch(/isBrowserTtsSupported/)
    expect(button).toMatch(/stopNarrationTurn\(turnId\)/)
    expect(button).not.toMatch(/await /)
    expect(button).not.toMatch(/fetch\(|\/api\/tts/)
    expect(button).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    const audio = read("lib/audio/browser-tts.ts")
    expect(audio).not.toMatch(/fetch\(|\/api\/tts/)
    expect(audio).toMatch(/speechSynthesis\.speak/)
    expect(audio).toMatch(/interrupted/)
    expect(audio).toMatch(/canceled/)
    expect(audio).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    const hook = read("hooks/useTTS.ts")
    expect(hook).toMatch(/interrupted/)
    expect(hook).toMatch(/canceled/)
    expect(hook).not.toMatch(/\/api\/tts/)
  })

  it("mounts the button on narration rows and keeps Listen", () => {
    const narration = read("components/hud/narration-panel.tsx")
    expect(narration).toMatch(/useTTS/)
    expect(narration).toMatch(/Listen/)
    expect(narration).toMatch(/ReadAloudButton/)
    const block = narration.slice(narration.indexOf("{isNarration && ("))
    expect(block).toMatch(/<ReadAloudButton text=\{displayMessage\} turnId=\{event\.id\} \/>/)
    expect(narration).not.toMatch(/\/api\/tts/)
    expect(narration).toMatch(/overflow-x-hidden/)
  })
})