import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("starter scenario survives the opening rebuild", () => {
  it("createGameWithEmptyPlayer accepts an allowlisted id and sets location", () => {
    const src = read("app/actions/game-actions.ts")
    const fn = src.slice(src.indexOf("export async function createGameWithEmptyPlayer"), src.indexOf("export async function setSessionContentMode"))
    expect(fn).toMatch(/scenarioId/)
    expect(fn).toMatch(/sanitizeStarterScenarioId/)
    expect(fn).toMatch(/applyStarterScenario/)
    expect(fn).toMatch(/scenario\s*\?\s*scenario\.location/)
    expect(fn).toMatch(/location:\s*startLocation/)
    expect(fn).not.toMatch(/matureMode:\s*true/)
    expect(fn).toMatch(/code: "ADVENTURE_LIMIT"/)
  })

  it("prepareGameStoryOpening re-applies the catalog and does not touch lastTurn", () => {
    const src = read("app/actions/game-engine-actions.ts")
    const fn = src.slice(
      src.indexOf("export async function prepareGameStoryOpening"),
      src.indexOf("export async function streamGameStoryOpening"),
    )
    expect(fn).toMatch(/starterScenarioById/)
    expect(fn).toMatch(/applyStarterScenario/)
    expect(fn).toMatch(/location: scenario\.location/)
    expect(fn).not.toMatch(/lastTurn/)
  })

  it("the opening chapter uses the scenario line and fallback", () => {
    const src = read("app/actions/game-engine-actions.ts")
    expect(src).toMatch(/openingSceneLine\(/)
    expect(src).toMatch(/openingFallbackFor\(/)
    expect(src).not.toMatch(/Set the scene in Rivervale at dusk/)
  })
})
