import { describe, expect, it } from "vitest"
import fs from "node:fs"

const engine = fs.readFileSync("app/actions/game-engine-actions.ts", "utf8")

describe("custom world opening source", () => {
  it("reapplies the seed inside prepare and does not name bookmarks or lastTurn there", () => {
    const start = engine.indexOf("export async function prepareGameStoryOpening")
    const end = engine.indexOf("export async function streamGameStoryOpening")
    const fn = engine.slice(start, end)
    expect(fn).toMatch(/parseCustomWorld/)
    expect(fn).toMatch(/applyCustomWorld/)
    expect(fn).toMatch(/parseArchivedAt/)
    expect(fn).toMatch(/starterScenarioById/)
    expect(fn).toMatch(/applyStarterScenario/)
    expect(fn).not.toMatch(/bookmarks/)
    expect(fn).not.toMatch(/lastTurn/)
  })

  it("uses the custom scene line only when no curated scenario is set", () => {
    expect(engine).toMatch(/customWorldSceneLine/)
    expect(engine).toMatch(/customWorldFallback/)
    expect(engine).toMatch(/customWorldOpeningGuidance/)
  })
})