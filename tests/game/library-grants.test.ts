import { describe, expect, it } from "vitest"
import { mergeMemory } from "@/lib/ai/story-memory-updater"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"

const basePatch = {
  scene: {
    where: "Rivervale",
    present: [],
    timeOfDay: "dusk",
    tension: 2 as const,
    beat: "quiet" as const,
  },
  facts: [],
  npcs: [],
  threads: [],
}

describe("library grants in memory merge", () => {
  it("appends a known item id and ignores unknown ids", () => {
    const base = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const next = mergeMemory(base, {
      ...basePatch,
      grants: [
        { kind: "item", id: "lantern_bullseye" },
        { kind: "item", id: "not_a_real_id" },
      ],
    })
    expect(next.heldItemIds).toContain("lantern_bullseye")
    expect(next.heldItemIds).not.toContain("not_a_real_id")
  })

  it("marks a real quest objective done", () => {
    const base = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const next = mergeMemory(base, {
      ...basePatch,
      questMarks: [
        {
          questId: "rivervale_lantern_debt",
          objectiveId: "rivervale_lantern_debt_1",
          done: true,
        },
      ],
    })
    expect(next.activeQuestId).toBe("rivervale_lantern_debt")
    expect(next.doneObjectiveIds).toContain("rivervale_lantern_debt_1")
  })
})