import { describe, expect, it } from "vitest"
import { QUESTLINE_MAIN_QUESTS } from "@/lib/game/content/quests"
import { evaluateQuestTurn } from "@/lib/game/quests/evaluate"
import { readQuestProgress } from "@/lib/game/quests/progress"

function turn(
  memory: Record<string, unknown>,
  input: Omit<Parameters<typeof evaluateQuestTurn>[0], "memory">,
) {
  const result = evaluateQuestTurn({ memory, ...input })
  return { memory: { ...memory, ...result.memoryPatch }, result }
}

describe("questline branching and failure", () => {
  it("records distinct consequences for each harbor choice branch", () => {
    const harbor = QUESTLINE_MAIN_QUESTS.find((q) => q.regionId === "harbor_estuary")
    expect(harbor).toBeTruthy()
    const choice = harbor!.steps.find((step) => step.completeWhen.type === "choice")
    expect(choice?.choices?.length).toBeGreaterThanOrEqual(2)

    const branches = choice!.choices!.map((c) => c.branch)
    const outcomes = branches.map((branch) => {
      let memory: Record<string, unknown> = {
        rollingSummary: { chapterIndex: 1 },
        world: { unlockedRegionIds: ["harbor_estuary"] },
        questProgress: [
          {
            questId: harbor!.id,
            status: "active",
            currentStepIds: [choice!.id],
            doneStepIds: harbor!.steps.filter((s) => s.id !== choice!.id).map((s) => s.id),
            branchChoices: {},
            updatedTurn: 1,
          },
        ],
      }
      memory = turn(memory, {
        turn: 2,
        locationId: choice!.locationId ?? "loc_sunken_court",
        regionId: "harbor_estuary",
        presentNpcIds: choice!.npcIds ?? [],
        storyItemIds: [],
        flags: [],
        questTags: [],
        rumourTags: [],
        beatTags: [],
        selection: {
          questId: harbor!.id,
          stepId: choice!.id,
          decisionId: choice!.completeWhen.type === "choice" ? choice!.completeWhen.decisionId : "",
          branch,
        },
      }).memory
      const row = readQuestProgress(memory).find((p) => p.questId === harbor!.id)
      return { branch, status: row?.status, flags: memory.questFlags, choice: row?.branchChoices }
    })

    expect(outcomes[0]?.choice?.[choice!.id]).toBe(branches[0])
    expect(outcomes[1]?.choice?.[choice!.id]).toBe(branches[1])
    expect(JSON.stringify(outcomes[0])).not.toBe(JSON.stringify(outcomes[1]))
  })

  it("fails a quest when failWhen is met", () => {
    const quest = QUESTLINE_MAIN_QUESTS.find((q) => q.steps.some((step) => step.failWhen))
    expect(quest).toBeTruthy()
    const step = quest!.steps.find((s) => s.failWhen)!
    const fail = step.failWhen!
    const memory = {
      rollingSummary: { chapterIndex: 1 },
      world: { unlockedRegionIds: [quest!.regionId ?? "harbor_estuary"] },
      questProgress: [
        {
          questId: quest!.id,
          status: "active",
          currentStepIds: [step.id],
          doneStepIds: [],
          branchChoices: {},
          updatedTurn: 1,
        },
      ],
    }
    const flags = fail.type === "flag" ? [fail.flag] : []
    const next = turn(memory, {
      turn: 3,
      locationId: step.locationId ?? "loc_harbor_docks",
      regionId: quest!.regionId,
      presentNpcIds: step.npcIds ?? [],
      storyItemIds: [],
      flags,
      questTags: [],
      rumourTags: [],
      beatTags: [],
    }).memory
    const row = readQuestProgress(next).find((p) => p.questId === quest!.id)
    expect(row?.status).toBe("failed")
    expect(row?.failHint).toBeTruthy()
  })

  it("completes a defeat stage when the combat hook records the target", () => {
    const quest = [...QUESTLINE_MAIN_QUESTS].find((q) =>
      q.steps.some((step) => step.completeWhen.type === "defeat"),
    )
    expect(quest).toBeTruthy()
    const step = quest!.steps.find((s) => s.completeWhen.type === "defeat")!
    const targetId = step.completeWhen.type === "defeat" ? step.completeWhen.targetId : ""
    const memory = {
      rollingSummary: { chapterIndex: 1 },
      world: { unlockedRegionIds: [quest!.regionId ?? "harbor_estuary"] },
      questProgress: [
        {
          questId: quest!.id,
          status: "active",
          currentStepIds: [step.id],
          doneStepIds: quest!.steps.filter((s) => s.id !== step.id).map((s) => s.id),
          branchChoices: {},
          updatedTurn: 1,
        },
      ],
      defeatedTargetIds: [targetId],
    }
    const next = turn(memory, {
      turn: 4,
      locationId: step.locationId ?? "loc_harbor_docks",
      regionId: quest!.regionId,
      presentNpcIds: [],
      storyItemIds: [],
      flags: [],
      questTags: [],
      rumourTags: [],
      beatTags: [],
      defeatedTargetIds: [targetId],
    }).memory
    const row = readQuestProgress(next).find((p) => p.questId === quest!.id)
    expect(row?.doneStepIds).toContain(step.id)
  })
})
