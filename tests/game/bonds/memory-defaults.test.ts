import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"

describe("bond memory defaults", () => {
  it("loads legacy saves with stranger stage and empty memory", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const legacy = JSON.parse(JSON.stringify(memory)) as Record<string, unknown>
    const npcs = legacy.npcs as Array<Record<string, unknown>>
    for (const n of npcs) {
      delete n.stage
      delete n.memory
      delete n.giftsReceived
    }
    const parsed = parseStoryMemory(legacy)
    const row = parsed?.npcs[0]
    expect(row?.stage).toBe("stranger")
    expect(row?.memory).toEqual([])
    expect(row?.giftsReceived).toEqual([])
  })
})