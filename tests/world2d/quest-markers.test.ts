import { describe, expect, it } from "vitest"
import { questMarkerKindForNpc } from "@/lib/world2d/quest-markers"

describe("world2d quest markers", () => {
  it("shows available on a quest giver with no progress", () => {
    expect(questMarkerKindForNpc({}, "ysra-venn")).toBe("available")
  })

  it("shows in-progress for giver while a romance quest is active", () => {
    const memory = {
      questProgress: [
        {
          questId: "q-harbor-ysra-crossing",
          status: "active",
          currentStepIds: ["ysra-friend"],
          doneStepIds: [],
          branchChoices: {},
          updatedTurn: 1,
        },
      ],
    }
    expect(questMarkerKindForNpc(memory, "ysra-venn")).toBe("in-progress")
  })
})