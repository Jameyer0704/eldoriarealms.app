import { describe, expect, it } from "vitest"
import { evaluateQuestTurn, parseQuestTags, type QuestTurnInput } from "@/lib/game/quests/evaluate"
import { finalizeQuestCompletion } from "@/lib/game/quests/library-engine"
import { readQuestProgress } from "@/lib/game/quests/progress"
import type { QuestDef } from "@/lib/game/quests/types"

const quest: QuestDef = {
  id: "q_qa_bell",
  title: "The practice bell",
  kind: "world",
  summary: "Test the signal.",
  startWhen: { type: "visit", locationId: "loc_qa_quay" },
  startStepId: "ring_bell",
  steps: [
    {
      id: "ring_bell",
      title: "Ring",
      journalText: "Pick a sound.",
      completeWhen: { type: "choice", decisionId: "signal" },
      next: { branch: "signal", options: { clear: [], alarm: ["warn_crew"] } },
      choices: [
        { branch: "clear", text: "Sound the bronze bell.", flags: ["qa_clear"] },
        { branch: "alarm", text: "Sound the silver bell.", flags: ["qa_alarm"] },
      ],
    },
    {
      id: "warn_crew",
      title: "Warn",
      journalText: "Speak to the crew.",
      completeWhen: { type: "talk", npcId: "ysra_venn" },
      next: [],
    },
  ],
  rewards: { xp: 95, gold: 20, text: "Practice reward.", items: ["i_qa_bell"] },
}
const tag = { questId: quest.id, stepId: "ring_bell" }
const selection = { ...tag, decisionId: "signal", branch: "clear" }
const base: QuestTurnInput = {
  memory: {},
  turn: 1,
  locationId: "loc_qa_quay",
  presentNpcIds: ["ysra_venn"],
  storyItemIds: [],
  flags: [],
  questTags: [tag],
  beatTags: [],
  rumourTags: [],
}
function play(overrides: Partial<QuestTurnInput>, def = quest) {
  return evaluateQuestTurn({
    ...base,
    ...overrides,
    catalog: {
      defs: [def],
      defById: (id) => (id === def.id ? def : undefined),
    },
  })
}

describe("authored quest evaluation", () => {
  it("blocks a declined friend from starting the static Ysra romance even on a later high stage", () => {
    for (const stage of ["friend", "beloved"]) {
      const memory = { npcs: [{ id: "ysra_venn", stage, romanceDeclined: true }] }
      const result = evaluateQuestTurn({ ...base, memory })
      expect(result.memoryPatch.questProgress.map((p) => p.questId)).not.toContain(
        "q_ysra_crossing",
      )
    }
  })

  it("accepts the authored tag alphabet", () => {
    expect(parseQuestTags("[QUEST: q-qa-bell | ring-bell]")).toEqual([
      { questId: "q-qa-bell", stepId: "ring-bell" },
    ])
  })

  it.each(["clear", "Sound the bronze bell."])(
    "matches the exact key or displayed label %s and closes the terminal branch",
    (lastChoiceText) => {
      const result = play({ lastChoiceText })
      expect(result.memoryPatch.questProgress).toMatchObject([
        {
          status: "complete",
          currentStepIds: [],
          doneStepIds: ["ring_bell"],
          branchChoices: { ring_bell: "clear" },
          completionCount: 1,
        },
      ])
      expect(result.memoryPatch.questFlags).toEqual(["qa_clear"])
      expect(result.completions).toMatchObject([
        { questId: quest.id, rewards: { items: ["i_qa_bell"] } },
      ])
      expect(result.notes.filter((n) => n.kind === "reward")).toHaveLength(1)
      const reloaded = JSON.parse(JSON.stringify(result.memoryPatch))
      const replay = play({ memory: reloaded, turn: 2, selection })
      expect(replay.completions).toEqual([])
      expect(replay.notes).toEqual([])
      expect(replay.memoryPatch.questProgress).toEqual(reloaded.questProgress)
    },
  )

  it("keeps a routed branch flat across reload and never lets the other choice win later", () => {
    const result = play({ selection: { ...selection, branch: "alarm" } })
    const memory = JSON.parse(JSON.stringify(result.memoryPatch))
    expect(readQuestProgress(memory)[0]?.currentStepIds).toEqual(["warn_crew"])
    expect(result.completions).toEqual([])
    const wrong = play({ memory, selection, turn: 2 })
    expect(wrong.memoryPatch.questFlags).toEqual(["qa_alarm"])
    expect(wrong.completions).toEqual([])
    const done = play({ memory, turn: 3, questTags: [{ ...tag, stepId: "warn_crew" }] })
    expect(done.memoryPatch.questProgress[0]).toMatchObject({
      status: "complete",
      branchChoices: { ring_bell: "alarm" },
    })
    expect(done.completions).toHaveLength(1)
  })

  it.each([
    { lastChoiceText: "anything at all" },
    { lastChoiceText: "unclear" },
    { lastChoiceText: "clear", questTags: [] },
    { selection: { ...selection, decisionId: "stale" } },
    { selection: { ...selection, branch: "constructor" } },
    { selection: { ...selection, stepId: "wrong" } },
    { selection: { ...selection, questId: "q_wrong" } },
  ])("leaves invalid input pending without effects (%j)", (input) => {
    const result = play(input)
    expect(result.memoryPatch.questProgress[0]).toMatchObject({
      status: "active",
      currentStepIds: ["ring_bell"],
      branchChoices: {},
    })
    expect(result.memoryPatch.questFlags).toEqual([])
    expect(result.completions).toEqual([])
  })

  it("does not finalize a completed run twice or credit it again on a later turn", () => {
    const once = finalizeQuestCompletion(
      quest,
      {
        questId: quest.id,
        status: "complete",
        currentStepIds: [],
        doneStepIds: ["ring_bell"],
        branchChoices: { ring_bell: "clear" },
        updatedTurn: 1,
      },
      1,
    )
    expect(once.rewards?.items).toEqual(["i_qa_bell"])
    for (const turn of [1, 50]) {
      const twice = finalizeQuestCompletion(quest, once.progress, turn)
      expect(twice.progress).toEqual(once.progress)
      expect(twice.rewards).toBeNull()
    }
  })
})
