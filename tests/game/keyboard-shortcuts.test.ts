import { describe, expect, it } from "vitest"
import { computeReadingProgress } from "@/lib/game/reading-progress"
import { matchGameShortcut } from "@/lib/game/keyboard-shortcuts"

describe("computeReadingProgress", () => {
  it("returns 0 when the content does not overflow", () => {
    expect(computeReadingProgress(0, 400, 400)).toBe(0)
    expect(computeReadingProgress(0, 100, 400)).toBe(0)
    expect(computeReadingProgress(0, 0, 0)).toBe(0)
  })

  it("clamps and rejects non-finite numbers", () => {
    expect(computeReadingProgress(50, 200, 100)).toBe(50)
    expect(computeReadingProgress(-10, 200, 100)).toBe(0)
    expect(computeReadingProgress(500, 200, 100)).toBe(100)
    expect(computeReadingProgress(Number.NaN, 200, 100)).toBe(0)
    expect(computeReadingProgress(0, Number.POSITIVE_INFINITY, 100)).toBe(0)
  })
})

describe("matchGameShortcut", () => {
  it("opens search on cmd or ctrl K and ignores composing, repeat, and plain typing", () => {
    expect(matchGameShortcut({ key: "k", metaKey: true })).toEqual({ id: "search", blockDefault: true })
    expect(matchGameShortcut({ key: "K", ctrlKey: true })).toEqual({ id: "search", blockDefault: true })
    expect(matchGameShortcut({ key: "k", metaKey: true, isComposing: true })).toBeNull()
    expect(matchGameShortcut({ key: "k", metaKey: true, repeat: true })).toBeNull()
    expect(matchGameShortcut({ key: "k" })).toBeNull()
    expect(matchGameShortcut({ key: "k", metaKey: true, altKey: true })).toBeNull()
    expect(matchGameShortcut({ key: "k", metaKey: true, shiftKey: true })).toBeNull()
    expect(matchGameShortcut({ key: "k", metaKey: true, composerFocused: true })).toEqual({
      id: "search",
      blockDefault: true,
    })
  })

  it("submits on cmd or ctrl enter only from the composer when idle", () => {
    expect(matchGameShortcut({ key: "Enter", metaKey: true, composerFocused: true })).toEqual({
      id: "submit",
      blockDefault: true,
    })
    expect(matchGameShortcut({ key: "Enter", ctrlKey: true, composerFocused: true, submitInFlight: true })).toBeNull()
    expect(matchGameShortcut({ key: "Enter", metaKey: true })).toBeNull()
    expect(matchGameShortcut({ key: "Enter", composerFocused: true })).toBeNull()
    expect(matchGameShortcut({ key: "Enter", metaKey: true, composerFocused: true, isComposing: true })).toBeNull()
  })

  it("closes search or the drawer on escape and ignores a bare escape", () => {
    expect(matchGameShortcut({ key: "Escape", searchOpen: true })).toEqual({ id: "dismiss", blockDefault: true })
    expect(matchGameShortcut({ key: "Escape", drawerOpen: true })).toEqual({ id: "dismiss", blockDefault: true })
    expect(matchGameShortcut({ key: "Escape" })).toBeNull()
    expect(matchGameShortcut({ key: "Escape", searchOpen: true, metaKey: true })).toBeNull()
    expect(matchGameShortcut({ key: "Escape", searchOpen: true, isComposing: true })).toBeNull()
  })
})