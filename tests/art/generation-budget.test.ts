import { describe, expect, it } from "vitest"
import {
  ANON_LIBRARY_ART_DAILY_CAP,
  LIBRARY_ART_DAILY_CAP,
  libraryArtGenerationAllowed,
} from "@/lib/art/generation-budget"

describe("library art budget", () => {
  it("allows the 8th user generation and blocks the 9th", () => {
    expect(libraryArtGenerationAllowed({ used: 7, cap: LIBRARY_ART_DAILY_CAP })).toBe(true)
    expect(libraryArtGenerationAllowed({ used: 8, cap: LIBRARY_ART_DAILY_CAP })).toBe(false)
  })

  it("caps anonymous misses at 12", () => {
    expect(libraryArtGenerationAllowed({ used: 11, cap: ANON_LIBRARY_ART_DAILY_CAP })).toBe(true)
    expect(libraryArtGenerationAllowed({ used: 12, cap: ANON_LIBRARY_ART_DAILY_CAP })).toBe(false)
  })
})