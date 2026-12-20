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
})