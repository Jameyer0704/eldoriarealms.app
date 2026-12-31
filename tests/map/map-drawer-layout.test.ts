import { describe, expect, it } from "vitest"
import {
  boxInside,
  layoutMapChart,
  layoutMapDrawer,
  MAP_DRAWER_PHONE,
  overlappingMapLabels,
} from "@/lib/game/explore/map-drawer-layout"
import { buildMapDrawerModel } from "@/lib/game/explore/map-drawer-model"

const HARBOR_MEMORY = {
  questFlags: {},
  questProgress: [
    {
      questId: "q_harbor_names_that_fade",
      status: "active",
      currentStepIds: ["sign_list"],
      doneStepIds: [],
      branchChoices: {},
      updatedTurn: 1,
    },
  ],
}

describe("map drawer label layout", () => {
  it("keeps every harbor label apart at 390x844", () => {
    const model = buildMapDrawerModel(HARBOR_MEMORY, "loc_harbor_docks")
    const layout = layoutMapDrawer(
      model.locations.map((place) => ({ id: place.id, label: place.name })),
      MAP_DRAWER_PHONE,
    )

    expect(model.locations.map((place) => place.name)).toEqual(
      expect.arrayContaining([
        "Harbor Docks",
        "Salt Market",
        "Lantern & Lark",
        "Salt Archive",
        "Maren Manor",
        "Tide Observatory",
        "Rivervale",
      ]),
    )
    expect(layout.width).toBe(390)
    expect(layout.height).toBe(844)
    expect(overlappingMapLabels(layout)).toEqual([])

    const viewport = { x: 0, y: 0, width: 390, height: 844 }
    for (const node of layout.nodes) {
      expect(boxInside(node.labelBox, viewport)).toBe(true)
      expect(boxInside(node.pin, viewport)).toBe(true)
    }
  })

  it("keeps labels apart when Rivervale is open", () => {
    const model = buildMapDrawerModel(
      { questFlags: { chapter_2_complete: true } },
      "loc_lantern_bridge",
    )
    const layout = layoutMapDrawer(
      model.locations.map((place) => ({ id: place.id, label: place.name })),
      MAP_DRAWER_PHONE,
    )
    expect(model.locations.length).toBeGreaterThan(8)
    expect(overlappingMapLabels(layout)).toEqual([])
  })

  it("keeps a measured 390px chart free of label overlap", () => {
    const model = buildMapDrawerModel(HARBOR_MEMORY, "loc_harbor_docks")
    const layout = layoutMapChart(
      model.locations.map((place) => ({ id: place.id, label: place.name })),
      { width: 366, height: 560 },
    )
    expect(overlappingMapLabels(layout)).toEqual([])
    for (const node of layout.nodes) {
      expect(boxInside(node.labelBox, { x: 0, y: 0, width: 366, height: 560 })).toBe(true)
    }
  })

  it("keeps the demo phone chart free of label overlap", () => {
    const harbor = buildMapDrawerModel(HARBOR_MEMORY, "loc_harbor_docks")
    const open = buildMapDrawerModel(
      { questFlags: { chapter_2_complete: true } },
      "loc_lantern_bridge",
    )
    for (const model of [harbor, open]) {
      const layout = layoutMapChart(
        model.locations.map((place) => ({ id: place.id, label: place.name })),
        { width: 364, height: 473 },
      )
      expect(overlappingMapLabels(layout)).toEqual([])
      for (const node of layout.nodes) {
        expect(boxInside(node.labelBox, { x: 0, y: 0, width: 364, height: 473 })).toBe(true)
        expect(boxInside(node.pin, { x: 0, y: 0, width: 364, height: 473 })).toBe(true)
      }
    }
  })
})
