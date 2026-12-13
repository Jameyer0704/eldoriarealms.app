import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("composer draft wiring", () => {
  it("hydrates, saves, and clears only after a successful action", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/loadComposerDraft/)
    expect(board).toMatch(/saveComposerDraft/)
    expect(board).toMatch(/clearComposerDraft/)
    expect(board).toMatch(/COMPOSER_DRAFT_DEBOUNCE_MS/)
    expect(board).toMatch(/navigator\.onLine/)
    expect(board).toMatch(/addEventListener\("online"/)
    expect(board).toMatch(/addEventListener\("offline"/)
    expect(board).toMatch(/You're offline\. This device still has your words\./)
    expect(board).toMatch(/That turn didn't land\. Your words are still here\./)
    expect(board).toMatch(/Retry Last Action/)
    expect(board).toMatch(/Restore to Input/)
    expect(board).toMatch(/min-h-\[44px\]/)
    expect(board).toMatch(/isTransportTurnFailure/)
    expect(board).toMatch(/sendInFlightRef/)
    const stream = board.slice(board.indexOf("const streamTurn = useCallback"))
    const success = stream.indexOf("pendingTurnRef.current = null")
    const catchAt = stream.indexOf("} catch (err) {")
    expect(success).toBeGreaterThan(-1)
    expect(catchAt).toBeGreaterThan(success)
    expect(stream.slice(success, catchAt)).toMatch(/clearComposerDraft/)
    expect(stream.slice(catchAt, catchAt + 800)).not.toMatch(/clearComposerDraft/)
    expect(stream.slice(catchAt, catchAt + 900)).toMatch(/isTransportTurnFailure/)
  })
})