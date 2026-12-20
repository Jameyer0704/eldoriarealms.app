import { describe, expect, it } from "vitest"
import { evaluateQuestTurn } from "@/lib/game/quests/evaluate"
import { readQuestProgress } from "@/lib/game/quests/progress"
import { npcRomanceStage } from "@/lib/game/quests/bond-stage-stub"

function turn(
  memory: Record<string, unknown>,
  input: Omit<Parameters<typeof evaluateQuestTurn>[0], "memory">,
): Record<string, unknown> {
  const result = evaluateQuestTurn({ memory, ...input })
  return { ...memory, ...result.memoryPatch }
}

describe("authored starter quests", () => {
  it("completes the main quest on a scripted harbor run", () => {
    let memory: Record<string, unknown> = {
      scene: { where: "Lantern Quay" },
      starterScenarioId: "sunken-court",
    }
    memory = turn(memory, {
      turn: 1,
      locationId: "loc_harbor_docks",
      presentNpcIds: [],
      storyItemIds: [],
      flags: ["opening_done"],
      questTags: [],
      rumourTags: [],
      beatTags: ["beat_opening_signed"],
    })
    memory = turn(memory, {
      turn: 2,
      locationId: "loc_harbor_docks",
      presentNpcIds: ["ysra_venn", "orren_vale"],
      storyItemIds: [],
      flags: ["opening_done"],
      questTags: [{ questId: "q_names_that_fade", stepId: "trust_register" }],
      rumourTags: [],
      beatTags: [],
      lastChoiceText: "Ysra",
    })
    memory = turn(memory, {
      turn: 3,
      locationId: "loc_harbor_docks",
      presentNpcIds: ["ysra_venn"],
      storyItemIds: ["i_salt_glass_bead"],
      flags: ["opening_done"],
      questTags: [],
      rumourTags: [],
      beatTags: ["beat_trust_ysra"],
    })
    memory = turn(memory, {
      turn: 4,
      locationId: "loc_salt_archive",
      presentNpcIds: [],
      storyItemIds: ["i_salt_glass_bead"],
      flags: ["opening_done"],
      questTags: [],
      rumourTags: [],
      beatTags: [],
      dice: { skill: "Perception", dc: 13, success: true },
    })
    memory = turn(memory, {
      turn: 5,
      locationId: "loc_maren_manor",
      presentNpcIds: ["cael_maren"],
      storyItemIds: ["i_salt_glass_bead"],
      flags: ["opening_done"],
      questTags: [{ questId: "q_names_that_fade", stepId: "question_cael" }],
      rumourTags: [],
      beatTags: ["beat_archive"],
    })
    memory = turn(memory, {
      turn: 6,
      locationId: "loc_sunken_court",
      presentNpcIds: [],
      storyItemIds: ["i_salt_glass_bead"],
      flags: ["opening_done"],
      questTags: [{ questId: "q_names_that_fade", stepId: "court_truth" }],
      rumourTags: [],
      beatTags: ["beat_cael"],
      lastChoiceText: "publish the proof",
    })
    const progress = readQuestProgress(memory)
    const main = progress.find((p) => p.questId === "q_names_that_fade")
    expect(main?.status).toBe("complete")
    expect(readQuestProgress(memory).find((p) => p.questId === "q_names_that_fade")?.doneStepIds).toContain(
      "court_truth",
    )
  })

  it("starts Ysra romance quest at friend bond", () => {
    const memory = {
      npcs: [{ id: "ysra_venn", stage: "friend" }],
    }
    expect(npcRomanceStage(memory, "ysra_venn")).toBe("friend")
    const result = evaluateQuestTurn({
      memory,
      turn: 2,
      locationId: "loc_moonpetal_grove",
      presentNpcIds: ["ysra_venn"],
      storyItemIds: [],
      flags: ["promise_kept_ysra"],
      questTags: [],
      rumourTags: [],
      beatTags: [],
    })
    const ysra = readQuestProgress(result.memoryPatch).find((p) => p.questId === "q_ysra_crossing")
    expect(ysra?.status).toBe("active")
  })
})