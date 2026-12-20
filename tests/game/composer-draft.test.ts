import { describe, expect, it } from "vitest"
import {
  COMPOSER_DRAFT_INDEX_KEY,
  COMPOSER_DRAFT_MAX_CHARS,
  COMPOSER_DRAFT_PREFIX,
  clearComposerDraft,
  isTransportTurnFailure,
  loadComposerDraft,
  saveComposerDraft,
} from "@/lib/game/composer-draft"

class MemoryStorage implements Storage {
  private map = new Map<string, string>()
  failTimes = 0
  get length() {
    return this.map.size
  }
  clear() {
    this.map.clear()
  }
  getItem(key: string) {
    return this.map.get(key) ?? null
  }
  key(index: number) {
    return [...this.map.keys()][index] ?? null
  }
  removeItem(key: string) {
    this.map.delete(key)
  }
  setItem(key: string, value: string) {
    if (this.failTimes > 0) {
      this.failTimes -= 1
      const error = new DOMException("quota", "QuotaExceededError")
      throw error
    }
    this.map.set(key, value)
  }
}

const A = "11111111-1111-4111-8111-111111111111"
const B = "22222222-2222-4222-8222-222222222222"

describe("composer draft", () => {
  it("stores and loads a trimmed draft per session", () => {
    const storage = new MemoryStorage()
    saveComposerDraft(storage, A, "  hello  ")
    expect(loadComposerDraft(storage, A)).toBe("hello")
    expect(loadComposerDraft(storage, B)).toBeNull()
    saveComposerDraft(storage, B, "other")
    clearComposerDraft(storage, A)
    expect(loadComposerDraft(storage, A)).toBeNull()
    expect(loadComposerDraft(storage, B)).toBe("other")
  })

  it("caps at 2000 characters and ignores a blank or a bad id", () => {
    const storage = new MemoryStorage()
    saveComposerDraft(storage, A, "x".repeat(5000))
    expect(loadComposerDraft(storage, A)?.length).toBe(COMPOSER_DRAFT_MAX_CHARS)
    saveComposerDraft(storage, A, "   ")
    expect(loadComposerDraft(storage, A)).toBeNull()
    saveComposerDraft(storage, "not-a-uuid", "nope")
    expect(storage.length).toBe(0)
    expect(loadComposerDraft(null, A)).toBeNull()
  })

  it("removes an expired draft without waiting for a quota error", () => {
    const storage = new MemoryStorage()
    const old = "33333333-3333-4333-8333-333333333333"
    storage.setItem(`${COMPOSER_DRAFT_PREFIX}${old}`, "stale")
    storage.setItem(
      COMPOSER_DRAFT_INDEX_KEY,
      JSON.stringify([{ sessionId: old, updatedAt: Date.now() - 31 * 24 * 60 * 60 * 1000 }]),
    )
    saveComposerDraft(storage, A, "kept")
    expect(loadComposerDraft(storage, A)).toBe("kept")
    expect(storage.getItem(`${COMPOSER_DRAFT_PREFIX}${old}`)).toBeNull()
    const index = JSON.parse(storage.getItem(COMPOSER_DRAFT_INDEX_KEY) ?? "[]") as { sessionId: string }[]
    expect(index.map((entry) => entry.sessionId)).toEqual([A])
  })

  it("drops stale index entries and retries once when the quota is full", () => {
    const storage = new MemoryStorage()
    const old = "33333333-3333-4333-8333-333333333333"
    storage.setItem(`${COMPOSER_DRAFT_PREFIX}${old}`, "stale")
    storage.setItem(
      COMPOSER_DRAFT_INDEX_KEY,
      JSON.stringify([{ sessionId: old, updatedAt: Date.now() - 31 * 24 * 60 * 60 * 1000 }]),
    )
    storage.failTimes = 1
    saveComposerDraft(storage, A, "kept")
    expect(loadComposerDraft(storage, A)).toBe("kept")
    expect(storage.getItem(`${COMPOSER_DRAFT_PREFIX}${old}`)).toBeNull()
  })

  it("treats a network failure as transport and a game code as not", () => {
    expect(isTransportTurnFailure("")).toBe(true)
    expect(isTransportTurnFailure("DM_UNAVAILABLE")).toBe(true)
    expect(isTransportTurnFailure("Failed to fetch")).toBe(true)
    expect(isTransportTurnFailure("Load failed")).toBe(true)
    expect(isTransportTurnFailure("NOT_YOUR_TURN")).toBe(false)
    expect(isTransportTurnFailure("AI_QUOTA_EXCEEDED")).toBe(false)
    expect(isTransportTurnFailure("PARTY_MUTED")).toBe(false)
    expect(isTransportTurnFailure("CHARACTER_DEATH")).toBe(false)
    expect(isTransportTurnFailure("GUEST_TURN_LIMIT")).toBe(false)
  })
})