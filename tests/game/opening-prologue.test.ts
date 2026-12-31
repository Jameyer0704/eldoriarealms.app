import { describe, expect, it } from "vitest"
import { OPENING_DM_WORD_CAP, OPENING_FALLBACK_NARRATION } from "@/lib/game/opening-prologue"
import { splitChoicesFromDmText } from "@/lib/game/dm-choices"

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}

describe("opening prologue", () => {
  it("requires three tagged opening choices", () => {
    expect(OPENING_DM_WORD_CAP).toMatch(/70–110 words/)
    expect(OPENING_DM_WORD_CAP).not.toMatch(/Rivervale/)
    expect(OPENING_DM_WORD_CAP).toMatch(/\[CHOICES\]/)
    expect(OPENING_DM_WORD_CAP).toMatch(/exactly 3 distinct actions, each tagged risk:, heart: or wit:/)
    expect(OPENING_DM_WORD_CAP).toMatch(/Persuasion · DC 12/)
    expect(OPENING_DM_WORD_CAP).toMatch(/Omit \[CHOICES\] only on rolls/)
    expect(OPENING_DM_WORD_CAP).not.toMatch(/Optionally add/)
    expect(OPENING_DM_WORD_CAP).not.toMatch(/150–250/)
    expect(OPENING_DM_WORD_CAP).not.toMatch(/mature|21\+/i)
  })

  it("fallback is a stake plus three distinct choices", () => {
    const { narration, choices } = splitChoicesFromDmText(OPENING_FALLBACK_NARRATION)
    expect(choices).toHaveLength(3)
    expect(new Set(choices.map((c) => c.toLowerCase())).size).toBe(3)
    expect(wordCount(narration)).toBeLessThanOrEqual(110)
    expect(narration.toLowerCase()).toMatch(/rivervale/)
    expect(OPENING_FALLBACK_NARRATION).not.toMatch(/mature|nsfw|21\+/i)
  })
})