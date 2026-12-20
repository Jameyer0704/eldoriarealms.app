import { describe, expect, it } from "vitest"
import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"
import { QUICK_REFERENCE } from "@/lib/game/quick-reference"

describe("quick reference", () => {
  it("describes the live play UI instead of retired gold choices", () => {
    expect(QUICK_REFERENCE.map((section) => section.title)).toEqual([
      "Playing Your Turn",
      "Dice & Skill Checks",
      "Story, Map & Quests",
      "Guest turns & saving",
    ])
    const text = QUICK_REFERENCE.map((section) => section.paragraphs.join(" ")).join("\n")
    expect(text).toMatch(/type what you do/i)
    expect(text).toMatch(/suggested choice/i)
    expect(text).toMatch(/roll banner/i)
    expect(text).toMatch(/\bStory\b/)
    expect(text).toMatch(/\bMap\b/)
    expect(text).toMatch(/\bQuests\b/)
    expect(text).toContain(String(GUEST_TURN_CAP))
    expect(text).toMatch(/guest/i)
    expect(text).not.toMatch(/gold choice/i)
    expect(text).not.toMatch(/Mark this turn/)
    expect(text).not.toMatch(/Your turn bar/)
    expect(text).not.toMatch(/Tools, then Dice/)
    expect(text).not.toMatch(/mature|adult|nsfw|erotica|18\+|21\+/i)
    expect(text).not.toMatch(/\*[^*]+\*/)
    for (const section of QUICK_REFERENCE) {
      expect(section.paragraphs.length).toBeGreaterThan(0)
      for (const paragraph of section.paragraphs) {
        expect(paragraph.trim().length).toBeGreaterThan(0)
      }
    }
  })
})
