import { describe, expect, it } from "vitest"
import {
  STORY_INIT_LOCK_TTL_MS,
  isStoryInitLockFresh,
  isStoryInitLockMessage,
} from "@/lib/game/story-init-lock"

describe("story init lock", () => {
  it("recognizes lock and legacy prep system messages", () => {
    expect(isStoryInitLockMessage("STORY_INIT_LOCK")).toBe(true)
    expect(isStoryInitLockMessage("The Dungeon Master prepares your opening…")).toBe(true)
    expect(isStoryInitLockMessage("other")).toBe(false)
  })

  it("treats locks older than 30s as stale", () => {
    const now = 1_000_000_000_000
    const fresh = new Date(now - STORY_INIT_LOCK_TTL_MS + 5_000)
    const stale = new Date(now - STORY_INIT_LOCK_TTL_MS - 1_000)
    expect(isStoryInitLockFresh(fresh, now)).toBe(true)
    expect(isStoryInitLockFresh(stale, now)).toBe(false)
  })
})