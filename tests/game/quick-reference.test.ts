import { describe, expect, it } from "vitest"
import { QUICK_REFERENCE } from "@/lib/game/quick-reference"

describe("quick reference", () => {
  it("has four sections about the live controls", () => {
    expect(QUICK_REFERENCE.map((section) => section.title)).toEqual([
      "Playing Your Turn",
      "Dice & Skill Checks",
      "Journal, Notes & Rewind",
      "Co-op & Exporting",
    ])
    const text = QUICK_REFERENCE.map((section) => section.paragraphs.join(" ")).join("\n")
    expect(text).toMatch(/Bold/)
    expect(text).toMatch(/Charming/)
    expect(text).toMatch(/Cautious/)
    expect(text).toMatch(/Tender/)
    expect(text).toMatch(/Witty/)
    expect(text).toMatch(/Favorite/)
    expect(text).toMatch(/Plot twist/)
    expect(text).toMatch(/Hilarious/)
    expect(text).toMatch(/Chills/)
    expect(text).toMatch(/Mark this turn/)
    expect(text).toMatch(/Tools/)
    expect(text).toMatch(/Dice/)
    expect(text).toMatch(/bookmark/)
    expect(text).toMatch(/25 pages/)
    expect(text).toMatch(/Personal notes/)
    expect(text).toMatch(/Rewind last turn/)
    expect(text).toMatch(/\/join\//)
    expect(text).toMatch(/Download story book/)
    expect(text).toMatch(/Download HTML Book/)
    expect(text).not.toMatch(/mature|adult|nsfw|erotica|18\+|21\+/i)
    for (const section of QUICK_REFERENCE) {
      expect(section.paragraphs.length).toBeGreaterThan(0)
      for (const paragraph of section.paragraphs) {
        expect(paragraph.trim().length).toBeGreaterThan(0)
      }
    }
  })
})