import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("session access guards on previously open actions", () => {
  it("binds event readers, explore writes, world inject, and opening prep to the shared helper", () => {
    const engine = read("app/actions/game-engine-actions.ts")
    const events = engine.slice(
      engine.indexOf("export async function getGameEvents"),
      engine.indexOf("async function addGameEvent"),
    )
    expect(events).toMatch(/assertSessionAccess/)
    expect(events).not.toMatch(/requireAuth/)

    const opening = engine.slice(
      engine.indexOf("export async function prepareGameStoryOpening"),
      engine.indexOf("export async function streamGameStoryOpening"),
    )
    expect(opening).toMatch(/assertSessionAccess/)

    const stream = engine.slice(
      engine.indexOf("export async function streamGameStoryOpening"),
      engine.indexOf("export async function initializeGameStory"),
    )
    expect(stream).toMatch(/assertSessionAccess/)

    const explore = read("app/actions/explore-state-actions.ts")
    expect(explore).toMatch(/assertSessionAccess/)
    expect(explore).not.toMatch(/requirePlayUser/)

    const world = read("app/actions/world-generation-actions.ts")
    const generate = world.slice(
      world.indexOf("export async function generateGameWorld"),
      world.indexOf("export async function getWorldState"),
    )
    expect(generate).toMatch(/assertSessionAccess/)
  })
})
