import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

function sliceExport(source: string, name: string): string {
  const start = source.indexOf(`export async function ${name}`)
  if (start < 0) return ""
  const next = source.indexOf("\nexport async function ", start + 10)
  return source.slice(start, next === -1 ? undefined : next)
}

describe("dm length action", () => {
  it("adds an owner-only save without changing the pacing seat check", () => {
    const file = read("app/actions/pacing-actions.ts")
    const pacing = sliceExport(file, "savePacingNote")
    const length = sliceExport(file, "saveDmLength")
    expect(pacing).toMatch(/players\.user_id/)
    expect(length).toMatch(/owner_user_id !== userId/)
    expect(length).not.toMatch(/players/)
    expect(length).toMatch(/parseDmLength/)
    expect(length).toMatch(/applyFreshDmLength/)
    expect(length).toMatch(/for\("update"\)/)
    expect(length).toMatch(/checkRateLimit\(`dm-length:\$\{userId\}`/)
    expect(length).toMatch(/limit: 20/)
    expect(length).not.toMatch(/generateText|fictionLimitViolation|FICTION_LIMIT/)
  })

  it("keeps length across opening, snapshot, and persist", () => {
    const engine = read("app/actions/game-engine-actions.ts")
    const openingStart = engine.indexOf("export async function prepareGameStoryOpening")
    const openingEnd = engine.indexOf("export async function streamGameStoryOpening")
    const opening = engine.slice(openingStart, openingEnd)
    expect(opening).toMatch(/parseDmLength/)
    expect(opening).not.toMatch(/bookmarks/)
    expect(opening).not.toMatch(/lastTurn/)
    const snapStart = engine.indexOf("async function captureTurnSnapshot")
    const snap = engine.slice(snapStart, engine.indexOf("\nasync function ", snapStart + 10))
    expect(snap).toMatch(/applyFreshDmLength/)
    const persistStart = engine.indexOf("async function persistStoryMemoryAfterTurn")
    const persist = engine.slice(persistStart, engine.indexOf("\nasync function ", persistStart + 10))
    expect(persist).toMatch(/applyFreshDmLength/)
  })
})