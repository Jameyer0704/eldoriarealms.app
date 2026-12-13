import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("sample turn preview markup", () => {
  it("stays local, tap-friendly, and lobby-safe", () => {
    const widget = read("components/marketing/sample-turn-preview.tsx")
    expect(widget).toMatch(/Preview a turn in Eldoria/)
    expect(widget).toMatch(/Try another choice/)
    expect(widget).toMatch(/Play This Adventure Free/)
    expect(widget).toMatch(/min-h-\[44px\]/)
    expect(widget).toMatch(/overflow-x-hidden/)
    expect(widget).toMatch(/d20/)
    expect(widget).toMatch(/\/\?scenario=/)
    expect(widget).toMatch(/aria-live="polite"/)
    expect(widget).not.toMatch(/fetch\(|generateText|createGameWithEmptyPlayer|startSolo|<img|CachedArtImage/)
    expect(widget).not.toMatch(/mature|nsfw|21\+|18\+|adult/i)

    const lobby = read("components/game-lobby.tsx")
    expect(lobby).toMatch(/<SampleTurnPreview/)
    expect(lobby).toMatch(/selectPreviewScenario/)
    expect(lobby).toMatch(/starterScenarioById\(searchParams\.get\("scenario"\)\)/)

    const startIdx = lobby.indexOf("const selectPreviewScenario")
    const startSoloIdx = lobby.indexOf("const startSolo")
    expect(startIdx).toBeGreaterThan(-1)
    expect(startSoloIdx).toBeGreaterThan(startIdx)
    const slice = lobby.slice(startIdx, startSoloIdx)
    expect(slice).not.toMatch(/startSolo|createGameWithEmptyPlayer/)
  })
})