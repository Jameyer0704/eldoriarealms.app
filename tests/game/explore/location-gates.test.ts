import { afterEach, describe, expect, it } from "vitest"
import {
  clearExploreActionIdempotencyCache,
  resolveExplorePlayerAction,
} from "@/lib/game/explore/action-resolve"
import {
  exploreActionRequestSchema,
  validateExplorePlayerAction,
} from "@/lib/game/explore/action-validate"
import {
  conditionsForLocation,
  evaluateCondition,
  filterHotspotsForView,
  type ConditionContext,
} from "@/lib/game/explore/conditions"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { exploreConditionSchema, type ExploreScene } from "@/lib/game/explore/schema"

const docks = requireExploreSceneByLocationId("loc-harbor-docks")
const doorId = "hs-exit-harbor-vaults"
const unlocked = [{ type: "travel", locationId: "loc-harbor-vaults" }]
const ambush = { questId: "q-harbor-names-that-fade", stepId: "vane-ambush" }
const empty: ConditionContext = {
  time: "afternoon",
  allowMature: false,
  questFlags: {},
  inventoryItemIds: new Set(),
  bondStages: {},
}

function doorRequest(
  options: { flag?: boolean; item?: string; flags?: Record<string, boolean> } = {},
) {
  return exploreActionRequestSchema.parse({
    action: {
      id: "test-door",
      sessionId: "gate-test",
      clientTurn: 0,
      source: "radial",
      verb: "go_through",
      target: { kind: "door", id: doorId },
    },
    locationId: docks.locationId,
    conditionContext: { questFlags: options.flags ?? { archive_key: options.flag ?? false } },
    economyState: { stacks: options.item ? [{ itemId: options.item, quantity: 1 }] : [] },
  })
}

function visible(scene: ExploreScene, ctx = empty) {
  return filterHotspotsForView(scene, ctx).some((h) => h.id === doorId)
}

afterEach(clearExploreActionIdempotencyCache)

describe("Harbor Vaults door", () => {
  it("requires the key independently of the scene's Mature Mode setting", () => {
    const scene = { ...docks, rating: "mature" as const }
    const memory = { questFlags: ["archive_key"] }
    expect(visible(scene, conditionsForLocation(scene, memory, false))).toBe(false)
    expect(visible(scene, conditionsForLocation(scene, {}, true))).toBe(false)
    expect(visible(scene, conditionsForLocation(scene, memory, true))).toBe(true)
  })

  it("hides the door and refuses a direct radial action without a key, flag or active ambush", () => {
    const req = doorRequest()
    expect(resolveExplorePlayerAction(req, docks)).toMatchObject({
      applied: [],
      refused: { reason: expect.any(String) },
    })
    expect(validateExplorePlayerAction(req, docks).ok).toBe(false)
    expect(visible(docks)).toBe(false)
  })

  it("enforces the exit's unlock independently of the hotspot visibility", () => {
    const scene = {
      ...docks,
      hotspots: docks.hotspots.map((h) => (h.id === doorId ? { ...h, visibleWhen: undefined } : h)),
    }
    expect(visible(scene)).toBe(false)
    expect(resolveExplorePlayerAction(doorRequest({ item: "wrong-key" }), scene).applied).toEqual(
      [],
    )
    expect(visible(scene, { ...empty, questFlags: { archive_key: true } })).toBe(true)
  })

  it.each([{ flag: true }, { item: "archive-key" }, { item: "archive_key" }])(
    "accepts documented key variants (%j)",
    (options) => {
      expect(resolveExplorePlayerAction(doorRequest(options), docks).applied).toEqual(unlocked)
    },
  )

  it("allows the exact ambush step, including a parallel active step, and rejects unrelated progress", () => {
    const at = (current: string[]) =>
      visible(docks, { ...empty, questProgress: { [ambush.questId]: current } })
    expect(at(["different"])).toBe(false)
    expect(at(["different", ambush.stepId])).toBe(true)
  })

  it("preserves the nested condition even without exit metadata", () => {
    const gate = docks.hotspots.find((h) => h.id === doorId)!.visibleWhen
    expect(evaluateCondition(gate, empty)).toBe(false)
    expect(evaluateCondition(gate, { ...empty, inventoryItemIds: new Set(["archive_key"]) })).toBe(
      true,
    )
  })
})

describe("authored location conditions", () => {
  it("evaluates all sibling clauses along with nested any, all and not", () => {
    const condition = exploreConditionSchema.parse({
      flag: "revealed",
      not: { flag: "gone" },
      all: [{ time: ["dusk"] }, { any: [{ flag: "ready" }, { hasItem: "key" }] }],
    })
    const ready = { ...empty, time: "dusk" as const, questFlags: { revealed: true, ready: true } }
    expect(evaluateCondition(condition, ready)).toBe(true)
    expect(evaluateCondition(condition, { ...ready, time: "morning" })).toBe(false)
    expect(evaluateCondition(condition, { ...ready, questFlags: { ready: true } })).toBe(false)
    expect(evaluateCondition(condition, { ...ready, questFlags: { revealed: true } })).toBe(false)
    expect(
      evaluateCondition(condition, { ...ready, questFlags: { ...ready.questFlags, gone: true } }),
    ).toBe(false)
    expect(evaluateCondition(exploreConditionSchema.parse({ any: [] }), empty)).toBe(false)
  })

  it("uses progression order for the friend gate in the Grove", () => {
    const scene = requireExploreSceneByLocationId("loc-moonpetal-grove")
    const at = (stage: string) =>
      filterHotspotsForView(scene, {
        ...empty,
        time: "night",
        bondStages: { "ysra-venn": stage },
      }).some((h) => h.id === "hs-npc-ysra-venn")
    expect(at("stranger")).toBe(false)
    expect(at("friend")).toBe(true)
    expect(at("beloved")).toBe(true)
  })

  it("treats an omitted unlock flag as false for locked exits", () => {
    const condition = { flag: "silkwood_toll_chosen", flagValue: false }
    expect(evaluateCondition(condition, empty)).toBe(true)
    expect(
      evaluateCondition(condition, { ...empty, questFlags: { silkwood_toll_chosen: true } }),
    ).toBe(false)
  })
})
