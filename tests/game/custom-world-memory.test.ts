import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory, parseStoryMemory, compactMemoryForPrompt } from "@/lib/game/story-memory"
import { applyCustomWorld, parseCustomWorld } from "@/lib/game/custom-world"

describe("custom world on story memory", () => {
  it("round-trips a seed and omits it from a memory that has none", () => {
    const seed = parseCustomWorld({
      settingId: "gothic-court",
      companionId: "velvet-spy",
      premise: "The clock strikes and the mask slips.",
    })
    expect(seed?.settingLabel).toBe("Gothic Court")
    const memory = applyCustomWorld(
      createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" }),
      seed!,
    )
    const parsed = parseStoryMemory(JSON.parse(JSON.stringify(memory)))
    expect(parsed?.customWorld).toEqual({
      settingId: "gothic-court",
      companionId: "velvet-spy",
      premise: "The clock strikes and the mask slips.",
    })
    expect(parsed?.starterScenarioId).toBeUndefined()
    const text = compactMemoryForPrompt(parsed!)
    expect(text).toContain("Gothic Court")
    expect(text).toContain("Velvet Spy")
    expect(text).not.toMatch(/archivedAt/)
    const plain = compactMemoryForPrompt(createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" }))
    expect(plain).not.toContain("World seed")
  })

  it("drops a custom world whose ids are not in the catalog", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const parsed = parseStoryMemory({ ...memory, customWorld: { settingId: "hollow-crown", companionId: "nope" } })
    expect(parsed?.customWorld).toBeUndefined()
  })
})