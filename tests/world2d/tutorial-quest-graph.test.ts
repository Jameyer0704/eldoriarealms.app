import { describe, expect, it } from "vitest"
import {
  RIVERVALE_TUTORIAL_QUEST,
  applyLearnSignal,
  emptyTutorialSnapshot,
  startTutorialProgress,
  tutorialConditionMet,
  tutorialGraphIsLinear,
  walkTutorialGraph,
} from "@/lib/world2d/tutorial"

describe("Rivervale tutorial quest graph", () => {
  it("uses the QUEST stream QuestDef shape and stays linear", () => {
    expect(RIVERVALE_TUTORIAL_QUEST.id).toBe("q_learn_rivervale_welcome")
    expect(RIVERVALE_TUTORIAL_QUEST.startStepId).toBe("learn_move")
    expect(RIVERVALE_TUTORIAL_QUEST.steps.map((step) => step.id)).toEqual([
      "learn_move",
      "learn_talk",
      "learn_inspect",
      "learn_pickup",
      "learn_journal",
      "learn_dice",
      "learn_fight",
      "learn_next",
    ])
    expect(tutorialGraphIsLinear()).toBe(true)
    expect(RIVERVALE_TUTORIAL_QUEST.steps[5]?.completeWhen).toEqual({
      type: "check",
      skill: "Perception/any",
      dc: 10,
    })
  })

  it("does not advance until the matching signal arrives", () => {
    const progress = startTutorialProgress()
    const snapshot = emptyTutorialSnapshot()
    expect(tutorialConditionMet(RIVERVALE_TUTORIAL_QUEST.steps[0]!.completeWhen, snapshot)).toBe(false)
    const moved = applyLearnSignal(snapshot, { type: "move" })
    expect(tutorialConditionMet(RIVERVALE_TUTORIAL_QUEST.steps[0]!.completeWhen, moved)).toBe(true)
    expect(progress.currentStepIds).toEqual(["learn_move"])
  })

  it("walks move, talk, inspect, pickup, journal, dice, fight, and next", () => {
    const { progress } = walkTutorialGraph([
      { type: "move" },
      { type: "talk", npcId: "kael-thornmantle" },
      { type: "inspect", hotspotId: "hs-toll-slate" },
      { type: "pickup", itemId: "i-rv-silver-lantern-charm" },
      { type: "journal" },
      { type: "dice", skill: "Perception", dc: 10, success: false },
      { type: "fight" },
      { type: "next" },
    ])
    expect(progress.status).toBe("complete")
    expect(progress.doneStepIds).toHaveLength(8)
    expect(progress.currentStepIds).toEqual([])
  })

  it("lets a failed dice check fail forward", () => {
    const { progress } = walkTutorialGraph([
      { type: "move" },
      { type: "talk" },
      { type: "inspect" },
      { type: "pickup" },
      { type: "journal" },
      { type: "dice", skill: "Perception", dc: 10, success: false },
    ])
    expect(progress.currentStepIds).toEqual(["learn_fight"])
  })
})
