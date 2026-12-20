import { describe, expect, it } from "vitest"
import {
  parseInlineYouCouldChoices,
  playableNarration,
  splitChoicesFromDmText,
  stripInlineChoiceProse,
} from "@/lib/game/dm-choices"

describe("inline You could choice fallback", () => {
  const inline =
    "Salt air clings to the rigging.\nYou could — Ask the ferryman — Inspect the crate — Wait by the mast"

  it("parses em-dash inline hints into distinct choices", () => {
    const parsed = parseInlineYouCouldChoices(inline)
    expect(parsed?.choices).toEqual([
      "Ask the ferryman",
      "Inspect the crate",
      "Wait by the mast",
    ])
    expect(parsed?.narration).toBe("Salt air clings to the rigging.")
    expect(splitChoicesFromDmText(inline).choices).toEqual(parsed!.choices)
  })

  it("strips duplicate inline hints when chips are shown", () => {
    const played = playableNarration(inline)
    expect(played.choices.length).toBeGreaterThanOrEqual(2)
    expect(played.narration).not.toMatch(/You could/i)
    expect(stripInlineChoiceProse(inline, true)).toBe("Salt air clings to the rigging.")
  })
})