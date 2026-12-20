import { describe, expect, it } from "vitest"
import { canonicalSpeakerName, isBlockedSpeakerName } from "@/lib/game/speaker-guard"
import { detectSpeakingNpcName } from "@/lib/game/scene-location"
import { parseStoryBeat } from "@/lib/game/story-text"

describe("pronoun speaker guard", () => {
  it("blocks pronoun and placeholder speaker ids", () => {
    for (const name of ["she", "He", "they", "someone", "the voice"]) {
      expect(isBlockedSpeakerName(name)).toBe(true)
      expect(canonicalSpeakerName(name)).toBeNull()
    }
    expect(canonicalSpeakerName("Miri")).toBe("Miri")
  })

  it("keeps dialogue unattributed when the tag is only a pronoun", () => {
    const blocks = parseStoryBeat('she: "The tide is turning."')
    expect(blocks[0]).toMatchObject({ kind: "dialogue", speaker: null })
    expect(detectSpeakingNpcName('**she** whispered, "Hello."')).toBeNull()
  })

  it("does not take she from a trailing speech tag", () => {
    const blocks = parseStoryBeat('"Stay close," she says.')
    expect(blocks[0]).toMatchObject({ kind: "dialogue", speaker: null, text: "Stay close" })
  })

  it("detects plain Name labels and quoted speech tags", () => {
    expect(detectSpeakingNpcName('Orren Vale: "That bell warns the captain."')).toBe("Orren Vale")
    expect(detectSpeakingNpcName('"They are moving," Orren Vale says.')).toBe("Orren Vale")
    expect(detectSpeakingNpcName('"Last ferry," she says.')).toBeNull()
    expect(detectSpeakingNpcName('she: "The tide is turning."')).toBeNull()
  })

  it("does not treat a pronoun as a portrait speaker id", () => {
    expect(isBlockedSpeakerName("she")).toBe(true)
    expect(isBlockedSpeakerName("Miri")).toBe(false)
  })

  it("never requests a portrait for a blocked speaker name", async () => {
    const fs = await import("node:fs")
    expect(fs.readFileSync("components/dialogue/speaker-chip.tsx", "utf8")).toMatch(/isBlockedSpeakerName/)
    expect(fs.readFileSync("components/hud/narration-panel.tsx", "utf8")).toMatch(/isBlockedSpeakerName/)
  })
})
