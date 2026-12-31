import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("composer draft wiring", () => {
  it("hydrates, saves, and clears only after a successful action", () => {
    const board = read("components/game-board.tsx")
    const session = read("hooks/use-play-session.ts")
    const composer = read("components/play/play-composer.tsx")
    expect(session).toMatch(/loadComposerDraft/)
    expect(composer).toMatch(/saveComposerDraft/)
    expect(session).toMatch(/clearComposerDraft/)
    expect(composer).toMatch(/COMPOSER_DRAFT_DEBOUNCE_MS/)
    expect(board).toMatch(/Retry action/)
    expect(session).toMatch(/isTransportTurnFailure/)
    expect(session).toMatch(/sendInFlight/)
    const stream = session.slice(session.indexOf("const streamTurn = useCallback"))
    const success = stream.indexOf("clearComposerDraft")
    const catchAt = stream.indexOf("} catch (err) {")
    expect(success).toBeGreaterThan(-1)
    expect(catchAt).toBeGreaterThan(success)
    expect(stream.slice(catchAt, catchAt + 1400)).not.toMatch(/clearComposerDraft/)
  })
})