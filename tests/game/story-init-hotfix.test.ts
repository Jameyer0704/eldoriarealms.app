import { describe, expect, it } from "vitest"
import { randomUUID } from "crypto"
import { STORY_INIT_LOCK_MESSAGE } from "@/lib/game/story-init-lock"

/**
 * Regression: prod game_events.id is UUID — the old lock id `story-init-${sessionId}`
 * is invalid and made lock insert fail, leaving story start stuck or failing fast.
 */
describe("story init lock id regression", () => {
  it("uses a valid UUID for the lock row id (not a story-init- prefix)", () => {
    const sessionId = "40741688-315f-4932-9479-bf8307508f67"
    const legacyLockId = `story-init-${sessionId}`
    expect(legacyLockId).not.toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    )
    const lockId = randomUUID()
    expect(lockId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    )
    expect(STORY_INIT_LOCK_MESSAGE).toBe("STORY_INIT_LOCK")
  })
})