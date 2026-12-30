import { describe, expect, it } from "vitest"
import {
  conditionsForLocation,
  evaluateCondition,
  filterHotspotsForView,
  type ConditionContext,
} from "@/lib/game/explore/conditions"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"

const ctx = (patch: Partial<ConditionContext> = {}): ConditionContext => ({
  time: "morning",
  allowMature: false,
  questFlags: {},
  inventoryItemIds: new Set(),
  bondStages: {},
  ...patch,
})

describe("dash and underscore ids in explore conditions", () => {
  it.each([
    ["q-harbor-names-that-fade", "vane-ambush", "q_harbor_names_that_fade", "vane_ambush"],
    ["q_harbor_names_that_fade", "vane_ambush", "q-harbor-names-that-fade", "vane-ambush"],
    ["q-harbor_names-that_fade", "vane_ambush", "q_harbor-names_that-fade", "vane-ambush"],
  ])("matches %s / %s against saved %s / %s", (questId, stepId, savedQuest, savedStep) => {
    const cond = { questStep: { questId, stepId } }
    expect(evaluateCondition(cond, ctx({ questProgress: { [savedQuest]: [savedStep] } }))).toBe(true)
    expect(evaluateCondition(cond, ctx({ questProgress: { [savedQuest]: savedStep } }))).toBe(true)
    expect(evaluateCondition(cond, ctx({ questFlags: { [`${savedQuest}:${savedStep}`]: true } }))).toBe(true)
    expect(evaluateCondition(cond, ctx({ questProgress: { [savedQuest]: ["another_step"] } }))).toBe(false)
    expect(evaluateCondition(cond, ctx({ questProgress: { q_other: [savedStep] } }))).toBe(false)
  })

  it("matches flags in either spelling and preserves flag values and negation", () => {
    expect(evaluateCondition({ flag: "archive-key" }, ctx({ questFlags: { archive_key: true } }))).toBe(true)
    expect(evaluateCondition({ flag: "archive_key" }, ctx({ questFlags: { "archive-key": true } }))).toBe(true)
    expect(evaluateCondition({ flag: "archive-key" }, ctx({ questFlags: { archive_key: false } }))).toBe(false)
    expect(evaluateCondition({ flag: "archive-key" }, ctx({ questFlags: { other_key: true } }))).toBe(false)
    expect(
      evaluateCondition(
        { flag: "gate-state", flagValue: "open" },
        ctx({ questFlags: { gate_state: "open" } }),
      ),
    ).toBe(true)
    expect(
      evaluateCondition(
        { flag: "gate-state", flagValue: "open" },
        ctx({ questFlags: { gate_state: "closed" } }),
      ),
    ).toBe(false)
    expect(
      evaluateCondition(
        { not: { flag: "archive-key" } },
        ctx({ questFlags: { archive_key: true } }),
      ),
    ).toBe(false)
  })

  it("opens the Vaults only during the active ambush step, without mutating the save", () => {
    const harbor = requireExploreSceneByLocationId("loc-harbor-docks")
    const exit = harbor.exits.find((e) => e.to.replaceAll("_", "-") === "loc-harbor-vaults")!
    const door = harbor.hotspots.find((h) => h.id === exit.hotspotId)!
    const memory = {
      questProgress: [
        {
          questId: "q_harbor_names_that_fade",
          status: "active",
          currentStepIds: ["vane_ambush"],
          doneStepIds: [],
        },
      ],
    }
    const before = JSON.stringify(memory)
    const visible = (m: Record<string, unknown>) =>
      filterHotspotsForView(harbor, conditionsForLocation(harbor, m, false)).some((h) => h.id === door.id)
    expect(visible(memory)).toBe(true)
    expect(JSON.stringify(memory)).toBe(before)
    expect(
      visible({ questProgress: [{ ...memory.questProgress[0], currentStepIds: ["trace_buyer"] }] }),
    ).toBe(false)
    expect(visible({ questProgress: [{ ...memory.questProgress[0], status: "complete" }] })).toBe(false)
  })
})
