import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

function sliceFn(source: string, name: string): string {
  const start = source.indexOf(`async function ${name}`)
  if (start < 0) return ""
  const next = source.indexOf("\nasync function ", start + 10)
  return source.slice(start, next === -1 ? undefined : next)
}

describe("pinned fact actions", () => {
  it("locks the row for the owner only and does not call a model", () => {
    const action = read("app/actions/pinned-facts-actions.ts")
    expect(action).toMatch(/"use server"/)
    expect(action).toMatch(/for\("update"\)/)
    expect(action).toMatch(/owner_user_id !== userId/)
    expect(action).not.toMatch(/players/)
    expect(action).toMatch(/addPinnedFact\(/)
    expect(action).toMatch(/removePinnedFact\(/)
    expect(action).toMatch(/checkRateLimit\(`pinned-facts:\$\{userId\}`/)
    expect(action).toMatch(/limit: 20/)
    expect(action).toMatch(/FICTION_LIMIT/)
    expect(action).not.toMatch(/grantCredits|maybeGrantPlayerReferralOnFirstTurn|generateText|buildDmSystemPrompt/)
  })

  it("keeps pins across opening, snapshot, and persist without naming bookmarks in the opening", () => {
    const engine = read("app/actions/game-engine-actions.ts")
    const openingStart = engine.indexOf("export async function prepareGameStoryOpening")
    const openingEnd = engine.indexOf("export async function streamGameStoryOpening")
    const opening = engine.slice(openingStart, openingEnd)
    expect(opening).toMatch(/parsePinnedFacts/)
    expect(opening).not.toMatch(/bookmarks/)
    expect(opening).not.toMatch(/lastTurn/)
    expect(sliceFn(engine, "captureTurnSnapshot")).toMatch(/applyFreshPinnedFacts/)
    expect(sliceFn(engine, "persistStoryMemoryAfterTurn")).toMatch(/applyFreshPinnedFacts/)
  })
})