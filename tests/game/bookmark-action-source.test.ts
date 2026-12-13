import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

function sliceFn(source: string, name: string): string {
  const start = source.indexOf(`async function ${name}`)
  const next = source.indexOf("\nasync function ", start + 10)
  return source.slice(start, next === -1 ? undefined : next)
}

describe("bookmark action source", () => {
  it("checks the seat, locks the row, and does not trust a client excerpt", () => {
    const action = read("app/actions/bookmark-actions.ts")
    expect(action).toMatch(/"use server"/)
    expect(action).toMatch(/for\("update"\)/)
    expect(action).toMatch(/owner_user_id/)
    expect(action).toMatch(/players\.user_id/)
    expect(action).toMatch(/event_type/)
    expect(action).toMatch(/bookmarkExcerpt/)
    expect(action).toMatch(/checkRateLimit\(`bookmark:\$\{userId\}`/)
    expect(action).toMatch(/limit: 30/)
    expect(action).not.toMatch(/grantCredits|maybeGrantPlayerReferralOnFirstTurn|generateText/)
    expect(action).not.toMatch(/excerpt:\s*[^b\n]/)
  })

  it("hides bookmarks from the model and restores them before the memory write", () => {
    const updater = read("lib/ai/story-memory-updater.ts")
    expect(updater).toMatch(/bookmarks:\s*_hiddenBookmarks/)
    const engine = read("app/actions/game-engine-actions.ts")
    const capture = sliceFn(engine, "captureTurnSnapshot")
    const persist = sliceFn(engine, "persistStoryMemoryAfterTurn")
    expect(capture).toMatch(/replaceBookmarks/)
    expect(persist).toMatch(/replaceBookmarks/)
    const opening = sliceFn(engine, "prepareGameStoryOpening")
    expect(opening).not.toMatch(/bookmarks/)
  })
})