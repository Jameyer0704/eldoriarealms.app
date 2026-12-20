import { describe, expect, it } from "vitest"
import fs from "node:fs"
import {
  FAILED_TURN_PREFIX,
  clearFailedTurn,
  loadFailedTurn,
  saveFailedTurn,
} from "@/lib/game/failed-turn"

class MemoryStorage implements Storage {
  private map = new Map<string, string>()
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
    this.map.set(key, value)
  }
}

const SESSION = "11111111-1111-4111-8111-111111111111"

describe("failed turn persistence", () => {
  it("keeps Retry state across a reload without storing narrator error text", () => {
    const storage = new MemoryStorage()
    saveFailedTurn(storage, SESSION, {
      text: "Ask who moved the lamps",
      uncertain: false,
      narrationCount: 3,
    })

    const restored = loadFailedTurn(storage, SESSION)
    expect(restored).toEqual({
      text: "Ask who moved the lamps",
      uncertain: false,
      narrationCount: 3,
    })

    const raw = storage.getItem(`${FAILED_TURN_PREFIX}${SESSION}`) ?? ""
    expect(raw).not.toMatch(/narrator stopped|momentarily unavailable|isn't connected/i)
    expect(raw).not.toMatch(/"event_type"/)
  })

  it("clears the saved Retry state and ignores a blank action", () => {
    const storage = new MemoryStorage()
    saveFailedTurn(storage, SESSION, { text: "Look around", uncertain: true })
    clearFailedTurn(storage, SESSION)
    expect(loadFailedTurn(storage, SESSION)).toBeNull()

    saveFailedTurn(storage, SESSION, { text: "   ", uncertain: false })
    expect(loadFailedTurn(storage, SESSION)).toBeNull()
    expect(loadFailedTurn(null, SESSION)).toBeNull()
  })

  it("restores Retry on the board after reload and never writes the error into the story log", () => {
    const board = fs.readFileSync("components/game-board.tsx", "utf8")
    expect(board).toMatch(/loadFailedTurn/)
    expect(board).toMatch(/saveFailedTurn/)
    expect(board).toMatch(/clearFailedTurn/)
    expect(board).toMatch(/useState<\{[\s\S]*?\} \| null>\(null\)/)
    expect(board).toMatch(/setFailedAction\(loadFailedTurn\(draftStorage\(\), nextId\)\)/)
    expect(board).not.toMatch(/setFailedAction\(null\)\s*\n\s*\}, \[initialSession\.id, soloCourt, harborDraft\]\)/)
    expect(board).not.toMatch(/narrator stopped[\s\S]{0,80}event_type:\s*"system"/)
    expect(board).toMatch(/releaseFailedDraft\(restore, message !== "DM_UNAVAILABLE"\)/)
    expect(board).toMatch(/handleSendAction\(failedAction\.text\)/)
    expect(board).toMatch(/Retry action/)
  })
})
