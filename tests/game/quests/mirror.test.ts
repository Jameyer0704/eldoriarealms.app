import { describe, expect, it } from "vitest"
import { mirrorQuestsToStoryMemory } from "@/lib/game/quests/mirror"
import type { QuestProgress } from "@/lib/game/quests/types"

describe("mirrorQuestsToStoryMemory", () => {
  it("marks done objectives from doneStepIds and maps romance to side", () => {
    const progress: QuestProgress[] = [
      {
        questId: "q_names_that_fade",
        status: "active",
        currentStepIds: ["trust_register"],
        doneStepIds: ["sign_list"],
        branchChoices: {},
        updatedTurn: 2,
      },
      {
        questId: "q_ysra_crossing",
        status: "active",
        currentStepIds: ["grove_dusk"],
        doneStepIds: ["ysra_friend"],
        branchChoices: {},
        updatedTurn: 4,
      },
    ]
    const mirrored = mirrorQuestsToStoryMemory(progress)
    const main = mirrored.find((q) => q.id === "q_names_that_fade")
    expect(main?.kind).toBe("main")
    expect(main?.objectives.find((o) => o.id === "sign_list")?.done).toBe(true)
    const romance = mirrored.find((q) => q.id === "q_ysra_crossing")
    expect(romance?.kind).toBe("side")
  })
})