import { describe, expect, it } from "vitest"
import { evaluateQuestTurn } from "@/lib/game/quests/evaluate"
import { readQuestProgress } from "@/lib/game/quests/progress"

const harborMemory = {
  scene: { where: "Lantern Quay" },
  starterScenarioId: "sunken-court",
}

describe("evaluateQuestTurn", () => {
  it("does not complete a step before its condition holds", () => {
    const memory: Record<string, unknown> = { ...harborMemory }
    const start = evaluateQuestTurn({
      memory,
      turn: 1,
      locationId: "loc_harbor_docks",
      presentNpcIds: [],
      storyItemIds: [],
      flags: [],
      questTags: [],
      rumourTags: [],
      beatTags: [],
    })
    memory = { ...memory, ...start.memoryPatch }
    const progress = readQuestProgress(memory)
    const main = progress.find((p) => p.questId === "q_names_that_fade")
    expect(main?.currentStepIds).toEqual(["sign_list"])
    expect(main?.doneStepIds).not.toContain("sign_list")
  })

  it("records branch choice journal hints", () => {
    const memory: Record<string, unknown> = {
      ...harborMemory,
      questProgress: [
        {
          questId: "q_names_that_fade",
          status: "active",
          currentStepIds: ["trust_register"],
          doneStepIds: ["sign_list"],
          branchChoices: {},
          updatedTurn: 2,
        },
      ],
    }
    const result = evaluateQuestTurn({
      memory,
      turn: 3,
      locationId: "loc_harbor_docks",
      presentNpcIds: ["ysra_venn"],
      storyItemIds: [],
      flags: ["opening_done"],
      questTags: [{ questId: "q_names_that_fade", stepId: "trust_register" }],
      rumourTags: [],
      beatTags: [],
      lastChoiceText: "I trust Ysra with the register",
    })
    const main = readQuestProgress(result.memoryPatch).find((p) => p.questId === "q_names_that_fade")
    expect(main?.branchChoices.trust_register).toBe("ysra")
    expect(main?.currentStepIds).toEqual(["cross_ysra"])
  })

  it("fail-forward on a failed check leaves quest active with failHint", () => {
    const memory = {
      questProgress: [
        {
          questId: "q_names_that_fade",
          status: "active",
          currentStepIds: ["archive_search"],
          doneStepIds: ["sign_list", "trust_register", "cross_ysra"],
          branchChoices: { trust_register: "ysra" },
          updatedTurn: 5,
        },
      ],
    }
    const result = evaluateQuestTurn({
      memory,
      turn: 6,
      locationId: "loc_salt_archive",
      presentNpcIds: [],
      storyItemIds: ["i_salt_glass_bead"],
      flags: ["opening_done"],
      questTags: [],
      rumourTags: [],
      beatTags: [],
      dice: { skill: "Perception", dc: 13, success: false },
    })
    const main = readQuestProgress(result.memoryPatch).find((p) => p.questId === "q_names_that_fade")
    expect(main?.status).toBe("active")
    expect(main?.failHint).toBeTruthy()
    expect(main?.currentStepIds).toEqual(["question_cael"])
  })
})