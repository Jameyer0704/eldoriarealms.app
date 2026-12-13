import { describe, expect, it } from "vitest"
import {
  DEFAULT_READER_PREFERENCES,
  READER_PREFS_KEY,
  parseReaderPreferences,
} from "@/lib/game/reader-preferences"

describe("reader preferences", () => {
  it("defaults to base type, normal leading, and sound off", () => {
    expect(READER_PREFS_KEY).toBe("eldoria_reader")
    expect(DEFAULT_READER_PREFERENCES).toEqual({
      fontSize: "base",
      lineComfort: "normal",
      sfxEnabled: false,
    })
    expect(parseReaderPreferences(null)).toEqual(DEFAULT_READER_PREFERENCES)
    expect(parseReaderPreferences("")).toEqual(DEFAULT_READER_PREFERENCES)
    expect(parseReaderPreferences("{")).toEqual(DEFAULT_READER_PREFERENCES)
  })

  it("keeps only known values and treats missing sound as off", () => {
    expect(
      parseReaderPreferences(JSON.stringify({ fontSize: "xl", lineComfort: "relaxed", sfxEnabled: true })),
    ).toEqual({ fontSize: "xl", lineComfort: "relaxed", sfxEnabled: true })
    expect(
      parseReaderPreferences(JSON.stringify({ fontSize: "tiny", lineComfort: "loose", sfxEnabled: "yes" })),
    ).toEqual(DEFAULT_READER_PREFERENCES)
    expect(parseReaderPreferences(JSON.stringify({ fontSize: "sm" })).sfxEnabled).toBe(false)
  })

  it("does not mention mature mode", () => {
    const src = JSON.stringify(DEFAULT_READER_PREFERENCES)
    expect(src).not.toMatch(/mature|nsfw|21\+/i)
  })
})