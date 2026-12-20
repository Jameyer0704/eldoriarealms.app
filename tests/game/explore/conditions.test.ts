import { describe, expect, it } from "vitest"

import {
  conditionsForLocation,
  evaluateCondition,
  filterHotspotsForView,
  hotspotVisible,
  questFlagsFromMemory,
} from "@/lib/game/explore/conditions"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import type { ExploreHotspot } from "@/lib/game/explore/schema"

const harbor = () => requireExploreSceneByLocationId("loc-harbor-docks")

describe("explore conditions", () => {
  it("reads quest flags from map or array storage", () => {
    expect(questFlagsFromMemory({ questFlags: { ysra_cove_unlocked: true } })).toMatchObject({
      ysra_cove_unlocked: true,
    })
    expect(questFlagsFromMemory({ questFlags: ["ysra_cove_unlocked", "other"] })).toMatchObject({
      ysra_cove_unlocked: true,
      other: true,
    })
  })

  it("gates Orren to dusk and night", () => {
    const orren = harbor().hotspots.find((h) => h.id === "hs-npc-orren-vale")!
    const day = {
      time: "morning" as const,
      allowMature: true,
      questFlags: {},
      inventoryItemIds: new Set<string>(),
      bondStages: {},
    }
    const dusk = { ...day, time: "dusk" as const }
    expect(hotspotVisible(orren, day)).toBe(false)
    expect(hotspotVisible(orren, dusk)).toBe(true)
  })

  it("reveals Ysra's Cove door when the unlock flag is set", () => {
    const cove = harbor().hotspots.find((h) => h.id === "hs-exit-ysras-cove")!
    const hidden = {
      time: "night" as const,
      allowMature: true,
      questFlags: {},
      inventoryItemIds: new Set<string>(),
      bondStages: {},
    }
    const unlocked = { ...hidden, questFlags: { ysra_cove_unlocked: true } }
    expect(hotspotVisible(cove, hidden)).toBe(false)
    expect(hotspotVisible(cove, unlocked)).toBe(true)
  })

  it("drops mature-rated hotspots when mature mode is off", () => {
    const matureHotspot: ExploreHotspot = {
      id: "hs-mature-test",
      type: "npc",
      label: "Hidden patron",
      shape: { kind: "circle", x: 0.5, y: 0.5, r: 0.05 },
      standAt: { x: 0.5, y: 0.5 },
      defaultAction: "talk",
      actions: ["talk"],
      rating: "mature",
    }
    const scene = { ...harbor(), hotspots: [...harbor().hotspots, matureHotspot] }
    const ctx = {
      time: "night" as const,
      allowMature: false,
      questFlags: {},
      inventoryItemIds: new Set<string>(),
      bondStages: {},
    }
    const ids = filterHotspotsForView(scene, ctx).map((h) => h.id)
    expect(ids).not.toContain("hs-mature-test")
    expect(ids).toContain("hs-tide-register")

    const matureCtx = { ...ctx, allowMature: true }
    expect(filterHotspotsForView(scene, matureCtx).map((h) => h.id)).toContain("hs-mature-test")
  })

  it("projects active quest steps with dashed and underscored gate keys", () => {
    const ctx = conditionsForLocation(harbor(), {
      questProgress: [
        {
          questId: "q_harbor_nerissa_salt_gold",
          status: "active",
          currentStepIds: ["outwit_crown_divers"],
          doneStepIds: [],
          branchChoices: {},
          updatedTurn: 1,
        },
      ],
    }, false)
    expect(ctx.questFlags["q-harbor-nerissa-salt-gold:outwit-crown-divers"]).toBe(true)
    expect(ctx.questFlags["q_harbor_nerissa_salt_gold:outwit_crown_divers"]).toBe(true)
  })

  it("evaluates nested not conditions", () => {
    expect(
      evaluateCondition({ not: { flag: "blocked" } }, {
        time: "morning",
        allowMature: true,
        questFlags: { blocked: true },
        inventoryItemIds: new Set<string>(),
        bondStages: {},
      }),
    ).toBe(false)
  })
})