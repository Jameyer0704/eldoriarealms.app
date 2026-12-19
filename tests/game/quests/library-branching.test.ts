import { describe, expect, it } from "vitest"
import { evaluateQuestTurn } from "@/lib/game/quests/evaluate"

function baseMemory() {
  return {
    rollingSummary: { chapterIndex: 3 },
    world: { worldFlags: ["manor_pact"], unlockedRegionIds: ["harbor_estuary", "rivervale"] },
    questProgress: [
      {
        questId: "q_names_that_fade",
        status: "complete",
        currentStepIds: [],
        doneStepIds: ["court_truth"],
        branchChoices: {},
        updatedTurn: 5,
      },
    ],
    questFlags: ["manor_pact"],
  }
}

describe("library quest branching", () => {
  it("progresses q_rv_bridge_ledger through loyalty branch", () => {
    let mem: Record<string, unknown> = baseMemory()
    let r = evaluateQuestTurn({
      memory: mem,
      turn: 6,
      locationId: "loc_rv_lantern_bridge",
      presentNpcIds: ["kael_rivervale"],
      storyItemIds: [],
      flags: [],
      questTags: [{ questId: "q_rv_bridge_ledger", stepId: "meet_kael" }],
      rumourTags: [],
      beatTags: [],
    })
    mem = { ...mem, ...r.memoryPatch }
    const active = r.memoryPatch.questProgress.find((p) => p.questId === "q_rv_bridge_ledger")
    expect(active?.status).toBe("active")

    r = evaluateQuestTurn({
      memory: mem,
      turn: 7,
      locationId: "loc_rv_lantern_bridge",
      presentNpcIds: [],
      storyItemIds: [],
      flags: [],
      questTags: [],
      rumourTags: [],
      beatTags: [],
      dice: { skill: "Investigation", dc: 13, success: true },
    })
    mem = { ...mem, ...r.memoryPatch }

    r = evaluateQuestTurn({
      memory: mem,
      turn: 8,
      locationId: "loc_rv_cider_cellar",
      presentNpcIds: ["isyra_veil"],
      storyItemIds: [],
      flags: [],
      questTags: [{ questId: "q_rv_bridge_ledger", stepId: "cellar_isyra" }],
      rumourTags: [],
      beatTags: [],
    })
    mem = { ...mem, ...r.memoryPatch }

    r = evaluateQuestTurn({
      memory: mem,
      turn: 9,
      locationId: "loc_rv_lantern_bridge",
      presentNpcIds: ["kael_rivervale"],
      storyItemIds: [],
      flags: [],
      questTags: [{ questId: "q_rv_bridge_ledger", stepId: "rivervale_loyalty" }],
      rumourTags: [],
      beatTags: [],
      lastChoiceText: "Save the inn and expose the courier",
    })
    mem = { ...mem, ...r.memoryPatch }

    r = evaluateQuestTurn({
      memory: mem,
      turn: 10,
      locationId: "loc_rv_lantern_bridge",
      presentNpcIds: ["kael_rivervale"],
      storyItemIds: [],
      flags: [],
      questTags: [{ questId: "q_rv_bridge_ledger", stepId: "save_kael_inn" }],
      rumourTags: [],
      beatTags: [],
    })

    const done = r.memoryPatch.questProgress.find((p) => p.questId === "q_rv_bridge_ledger")
    expect(done?.status).toBe("complete")
    expect(r.memoryPatch.questFlags).toContain("rivervale_loyalty")
    expect(r.memoryPatch.questFlags).toContain("unlock_llerivalen")
  })
})