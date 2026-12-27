import { describe, expect, it } from "vitest"
import { SLICE_MAIN_QUEST, SLICE_MAIN_QUEST_ID } from "@/lib/game/content/quests"
import { questDefById } from "@/lib/game/quests/authored"
import { evaluateQuestTurn } from "@/lib/game/quests/evaluate"
import {
  QUEST_COMBAT_HOOK,
  QUEST_ITEM_HOOK,
  QUEST_SAVE_HOOK,
} from "@/lib/game/quests/hooks"
import {
  journalPinView,
  pinQuest,
  readPinnedQuestId,
  unpinQuest,
} from "@/lib/game/quests/journal-pin"
import { readQuestProgress } from "@/lib/game/quests/progress"

function turn(
  memory: Record<string, unknown>,
  input: Omit<Parameters<typeof evaluateQuestTurn>[0], "memory">,
) {
  const result = evaluateQuestTurn({ memory, ...input })
  return { memory: { ...memory, ...result.memoryPatch }, result }
}

describe("Rivervale slice quest", () => {
  it("is a three-stage main quest registered on the client catalog", () => {
    expect(SLICE_MAIN_QUEST.kind).toBe("main")
    expect(SLICE_MAIN_QUEST.regionId).toBe("rivervale")
    expect(SLICE_MAIN_QUEST.steps).toHaveLength(3)
    expect(questDefById(SLICE_MAIN_QUEST_ID)?.id).toBe(SLICE_MAIN_QUEST_ID)
  })

  it("starts on the Lantern Bridge, including the world2d hyphen location id", () => {
    const { memory } = turn(
      {
        rollingSummary: { chapterIndex: 1 },
        world: { unlockedRegionIds: ["rivervale"] },
      },
      {
        turn: 1,
        locationId: "loc-lantern-bridge",
        regionId: "rivervale",
        presentNpcIds: [],
        storyItemIds: [],
        flags: [],
        questTags: [],
        rumourTags: [],
        beatTags: [],
      },
    )
    const row = readQuestProgress(memory).find((p) => p.questId === SLICE_MAIN_QUEST_ID)
    expect(row?.status).toBe("active")
    expect(row?.currentStepIds).toEqual([SLICE_MAIN_QUEST.startStepId])
    expect(readPinnedQuestId(memory)).toBe(SLICE_MAIN_QUEST_ID)
  })

  it("advances through talk stages and records the closing choice", () => {
    let memory: Record<string, unknown> = {
      rollingSummary: { chapterIndex: 1 },
      world: { unlockedRegionIds: ["rivervale"] },
    }
    memory = turn(memory, {
      turn: 1,
      locationId: "loc_rv_lantern_bridge",
      regionId: "rivervale",
      presentNpcIds: ["kael_rivervale"],
      interactedNpcId: "kael_rivervale",
      storyItemIds: [],
      flags: [],
      questTags: [{ questId: SLICE_MAIN_QUEST_ID, stepId: "meet_kael" }],
      rumourTags: [],
      beatTags: [],
    }).memory
    let row = readQuestProgress(memory).find((p) => p.questId === SLICE_MAIN_QUEST_ID)
    expect(row?.doneStepIds).toContain("meet_kael")
    expect(row?.currentStepIds).toEqual(["ask_gran"])

    memory = turn(memory, {
      turn: 2,
      locationId: "loc-tarnished-flagon",
      regionId: "rivervale",
      presentNpcIds: ["gran_innkeep"],
      interactedNpcId: "gran_innkeep",
      storyItemIds: [],
      flags: [],
      questTags: [{ questId: SLICE_MAIN_QUEST_ID, stepId: "ask_gran" }],
      rumourTags: [],
      beatTags: [],
    }).memory
    row = readQuestProgress(memory).find((p) => p.questId === SLICE_MAIN_QUEST_ID)
    expect(row?.currentStepIds).toEqual(["bridge_choice"])

    memory = turn(memory, {
      turn: 3,
      locationId: "loc_rv_lantern_bridge",
      regionId: "rivervale",
      presentNpcIds: ["kael_rivervale"],
      storyItemIds: [],
      flags: [],
      questTags: [],
      rumourTags: [],
      beatTags: [],
      selection: {
        questId: SLICE_MAIN_QUEST_ID,
        stepId: "bridge_choice",
        decisionId: "bridge_choice",
        branch: "stand_with_kael",
        npcId: "kael_rivervale",
      },
    }).memory
    row = readQuestProgress(memory).find((p) => p.questId === SLICE_MAIN_QUEST_ID)
    expect(row?.status).toBe("complete")
    expect(row?.branchChoices.bridge_choice).toBe("stand_with_kael")
  })
})

describe("slice journal pin", () => {
  it("pins and unpins the slice quest", () => {
    const pinned = pinQuest({}, SLICE_MAIN_QUEST_ID)
    expect(readPinnedQuestId(pinned)).toBe(SLICE_MAIN_QUEST_ID)
    expect(readPinnedQuestId(unpinQuest(pinned))).toBeUndefined()
  })

  it("builds a pinned journal view instead of an empty pin", () => {
    const memory = pinQuest(
      {
        questProgress: [
          {
            questId: SLICE_MAIN_QUEST_ID,
            status: "active",
            currentStepIds: ["meet_kael"],
            doneStepIds: [],
            branchChoices: {},
            updatedTurn: 1,
          },
        ],
      },
      SLICE_MAIN_QUEST_ID,
    )
    const view = journalPinView(memory)
    expect(view.empty).toBe(false)
    expect(view.title).toBe(SLICE_MAIN_QUEST.title)
    expect(view.nextObjective).toMatch(/Kael/i)
  })

  it("reports no pin when nothing is tracked", () => {
    expect(journalPinView({}).empty).toBe(true)
  })
})

describe("Codex hooks", () => {
  it("exposes item, save, and combat interfaces without implementing those streams", () => {
    expect(QUEST_ITEM_HOOK.rewardItemKeys(SLICE_MAIN_QUEST)).toContain("i_rv_cider_locket")
    const saved = QUEST_SAVE_HOOK.write(QUEST_SAVE_HOOK.read({}), {
      trackedQuestId: SLICE_MAIN_QUEST_ID,
      questProgress: [],
    })
    expect(QUEST_SAVE_HOOK.read(saved).trackedQuestId).toBe(SLICE_MAIN_QUEST_ID)
    expect(QUEST_COMBAT_HOOK.defeatFlag("foe_toll_guard")).toBe("defeated_foe_toll_guard")
  })
})
