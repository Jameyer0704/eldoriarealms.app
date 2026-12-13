import { describe, expect, it } from "vitest"
import { compactMemoryForPrompt, createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"

describe("structured story memory", () => {
  it("parses a version-1 memory that has no new fields", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const parsed = parseStoryMemory(JSON.parse(JSON.stringify(memory)))
    expect(parsed?.version).toBe(1)
    expect(parsed?.companions.map((c) => c.name)).toContain("Miri Vale")
    expect(parsed?.player.craft).toBeUndefined()
  })

  it("keeps the look line inside a 500 character budget", () => {
    const memory = createEmptyStoryMemory({
      pronouns: "she/her",
      loveInterest: "women",
      lookVibe: "Tall fae, golden hair, amber eyes, fae wings, travel cloak, playful.",
    })
    memory.facts = Array.from({ length: 30 }, (_, i) => `Fact number ${i} about the Hollow Crown and the road.`)
    const text = compactMemoryForPrompt(memory, 500)
    expect(text.length).toBeLessThanOrEqual(500)
    expect(text).toContain("### Character look")
    expect(text).toContain("golden hair")
    expect(text).toContain("Hollow Crown")
  })

  it("does not drop a custom primary companion", () => {
    const memory = createEmptyStoryMemory({
      pronouns: "they/them",
      loveInterest: "anyone",
      companion: { source: "custom", name: "Rowan", archetype: "gentle-knight", vibe: "tender" },
    })
    expect(memory.companions.some((c) => c.name === "Rowan" && c.primary && c.romanceable)).toBe(true)
  })
})