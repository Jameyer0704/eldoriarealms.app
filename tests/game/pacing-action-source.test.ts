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

describe("pacing action source", () => {
  it("checks owner or seat, locks the row, and does not call a model", () => {
    const action = read("app/actions/pacing-actions.ts")
    expect(action).toMatch(/"use server"/)
    expect(action).toMatch(/for\("update"\)/)
    expect(action).toMatch(/owner_user_id/)
    expect(action).toMatch(/players\.user_id/)
    expect(action).toMatch(/pacingNoteDecision/)
    expect(action).toMatch(/applyFreshPacingNote/)
    expect(action).toMatch(/checkRateLimit\(`pacing:\$\{userId\}`/)
    expect(action).toMatch(/limit: 20/)
    expect(action).toMatch(/FICTION_LIMIT/)
    expect(action).not.toMatch(/grantCredits|maybeGrantPlayerReferralOnFirstTurn|generateText|buildDmSystemPrompt/)
  })

  it("keeps the note across opening, snapshot, and persist without naming bookmarks in the opening", () => {
    const engine = read("app/actions/game-engine-actions.ts")
    const openingStart = engine.indexOf("export async function prepareGameStoryOpening")
    const openingEnd = engine.indexOf("export async function streamGameStoryOpening")
    const opening = engine.slice(openingStart, openingEnd)
    expect(opening).toMatch(/parsePacingNote/)
    expect(opening).not.toMatch(/bookmarks/)
    expect(opening).not.toMatch(/lastTurn/)
    expect(sliceFn(engine, "captureTurnSnapshot")).toMatch(/applyFreshPacingNote/)
    expect(sliceFn(engine, "persistStoryMemoryAfterTurn")).toMatch(/applyFreshPacingNote/)
  })
})