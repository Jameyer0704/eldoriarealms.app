/**
 * TEST-ONLY tutorial / first-steps audit for lib/world2d/tutorial.
 */
import { describe, expect, it } from "vitest"
import {
  RIVERVALE_TUTORIAL_PICKUP_ITEM_ID,
  advanceTutorialQuest,
  currentTutorialStep,
  defaultLearnProgress,
  emptyTutorialSnapshot,
  isRivervaleSliceLocation,
  parseLearnProgress,
  readLearnProgressFromMemory,
  skipTutorialProgress,
  startTutorialProgress,
  tutorialGraphIsLinear,
  walkTutorialGraph,
  writeLearnProgressToMemory,
  type LearnSignal,
} from "@/lib/world2d/tutorial"

const fullWalk: LearnSignal[] = [
  { type: "move" },
  { type: "talk", npcId: "kael-thornmantle" },
  { type: "inspect", hotspotId: "hs-toll-slate" },
  { type: "pickup", itemId: RIVERVALE_TUTORIAL_PICKUP_ITEM_ID },
  { type: "journal" },
  { type: "dice", skill: "Perception" },
  { type: "fight" },
  { type: "next" },
] as LearnSignal[]

describe("tutorial first steps", () => {
  it("starts at learn_move and the graph is linear", () => {
    const p = startTutorialProgress()
    expect(p.status).toBe("active")
    expect(currentTutorialStep(p)?.id).toBe("learn_move")
    expect(tutorialGraphIsLinear()).toBe(true)
  })

  it("a new player's saved progress is 'offered', not active", () => {
    const d = defaultLearnProgress()
    expect(d.tutorialStatus).toBe("offered")
    expect(d.quest.currentStepIds).toEqual([])
  })

  it("does not advance when the signal is for a later step (out of order)", () => {
    let snap = emptyTutorialSnapshot()
    const p = startTutorialProgress()
    const next = advanceTutorialQuest(p, snap)
    expect(currentTutorialStep(next)?.id).toBe("learn_move")
  })

  it("skip marks the tutorial quest failed with a replay hint", () => {
    const s = skipTutorialProgress(startTutorialProgress())
    expect(s.status).toBe("failed")
    expect(s.failHint).toMatch(/replay/i)
  })

  it("progress survives a save/reload round trip through story memory", () => {
    const started = { ...defaultLearnProgress(), tutorialStatus: "active" as const, quest: startTutorialProgress() }
    const moved = walkTutorialGraph(fullWalk.slice(0, 2))
    const saved = writeLearnProgressToMemory({ version: 1 }, { ...started, quest: moved.progress })
    const reloaded = readLearnProgressFromMemory(JSON.parse(JSON.stringify(saved)))
    expect(reloaded.tutorialStatus).toBe("active")
    expect(reloaded.quest.doneStepIds).toEqual(moved.progress.doneStepIds)
    expect(reloaded.quest.currentStepIds).toEqual(moved.progress.currentStepIds)
  })

  it("corrupt saved progress falls back to defaults instead of throwing", () => {
    expect(parseLearnProgress("garbage").tutorialStatus).toBe("offered")
    expect(parseLearnProgress({ tutorialStatus: "active", quest: { doneStepIds: [1, "learn_move"] } }).quest.doneStepIds).toEqual(["learn_move"])
    expect(readLearnProgressFromMemory(null).tutorialStatus).toBe("offered")
  })

  it("tutorial gate: Rivervale labels and ids are in, Harbor docks is out", () => {
    expect(isRivervaleSliceLocation("Rivervale")).toBe(true)
    expect(isRivervaleSliceLocation("loc_rivervale_quays")).toBe(true)
    expect(isRivervaleSliceLocation("loc-lantern-bridge")).toBe(true)
    expect(isRivervaleSliceLocation("loc_harbor_docks")).toBe(false)
    expect(isRivervaleSliceLocation(null)).toBe(false)
  })

  it("a full signal walk (move, talk, inspect, pickup, journal, dice, fight, next) completes all 8 steps", () => {
    const { progress } = walkTutorialGraph(fullWalk)
    expect(progress.status).toBe("complete")
    expect(progress.doneStepIds).toHaveLength(8)
  })

  it("the walk stops at learn_fight until the fight signal arrives", () => {
    const { progress } = walkTutorialGraph(fullWalk.slice(0, 6))
    expect(currentTutorialStep(progress)?.id).toBe("learn_fight")
  })
})
