import { describe, expect, it } from "vitest"
import {
  containsInternalStoryLeak,
  sanitizeStoryText,
  stripChoiceProtocol,
} from "@/components/story/sanitize-story"

describe("sanitizeStoryText", () => {
  it("strips the __choices__ protocol and never leaves the raw suffix", () => {
    const raw =
      'Lantern light paints the quay.\n__choices__:["Ask Nerissa","Walk the pier","Wait"]'
    const clean = sanitizeStoryText(raw)
    expect(clean).toBe("Lantern light paints the quay.")
    expect(clean).not.toContain("__choices__")
    expect(clean).not.toContain("Ask Nerissa")
  })

  it("strips a [CHOICES] block from narration", () => {
    const clean = sanitizeStoryText("The tide turns.\n[CHOICES]\n1. Stay\n2. Leave")
    expect(clean).toBe("The tide turns.")
    expect(clean).not.toMatch(/\[CHOICES\]/i)
  })

  it("hides internal labels and stored ids from player-facing copy", () => {
    const clean = sanitizeStoryText(
      "Explore talk with npc_nerissa_tide at loc_harbor_docks. Dungeon Master waits.",
    )
    expect(clean.toLowerCase()).not.toContain("explore talk")
    expect(clean).not.toContain("npc_nerissa_tide")
    expect(clean).not.toContain("loc_harbor_docks")
    expect(clean.toLowerCase()).not.toContain("dungeon master")
    expect(containsInternalStoryLeak(clean)).toBe(false)
  })

  it("keeps ordinary romantasy prose intact", () => {
    const prose = "Nerissa smiles, careful and curious, as the harbor lanterns sway."
    expect(sanitizeStoryText(prose)).toBe(prose)
  })
})

describe("stripChoiceProtocol", () => {
  it("returns narration and parsed choice strings without protocol text", () => {
    const result = stripChoiceProtocol(
      'Rain on the square.\n__choices__:["heart: Stay close","Walk on","risk: Climb the mast"]',
    )
    expect(result.narration).toBe("Rain on the square.")
    expect(result.choices).toEqual([
      "heart: Stay close",
      "Walk on",
      "risk: Climb the mast",
    ])
    expect(result.narration).not.toContain("__choices__")
  })
})
