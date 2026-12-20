import { describe, expect, it } from "vitest"
import { readQuestProgress } from "@/lib/game/quests/progress"
import { buildAdventureJournal, buildReaderJournal } from "@/lib/game/adventure-journal"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"

describe("old saves without questProgress", () => {
  it("reads quest progress as empty array", () => {
    expect(readQuestProgress({})).toEqual([])
    expect(readQuestProgress(null)).toEqual([])
  })

  it("still builds reader journal for tideglass-less seeded memory", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const journal = buildAdventureJournal(memory)
    expect(journal.quests.length).toBeGreaterThan(0)
    const reader = buildReaderJournal(memory)
    expect(reader.places.map((p) => p.name)).toContain("Rivervale")
  })
})