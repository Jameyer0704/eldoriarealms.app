import { describe, expect, it } from "vitest"
import {
  buildMapDrawerModel,
  mapDrawerPlateSrc,
  mapRoadsForLocations,
  questMarkersFromMemory,
} from "@/lib/game/explore/map-drawer-model"
import { lockedTravelMessage } from "@/lib/game/explore/travel-lock-message"

describe("map drawer model", () => {
  it("shows the open harbor and a locked Rivervale with the chapter reason", () => {
    const model = buildMapDrawerModel({}, "loc_harbor_docks")
    const names = model.locations.map((place) => place.name)
    expect(names).toEqual(
      expect.arrayContaining([
        "Harbor Docks",
        "Salt Market",
        "Lantern & Lark",
        "Salt Archive",
        "Maren Manor",
        "Tide Observatory",
        "Moon Garden",
        "Rivervale",
      ]),
    )
    expect(names).not.toContain("Harbor Vaults")
    expect(names).not.toContain("Tarnished Flagon")
    expect(model.locks).toEqual([
      {
        locationId: "loc_lantern_bridge",
        reason: lockedTravelMessage("loc_lantern_bridge", "chapter_2_complete"),
      },
    ])
    expect(model.locks[0]?.reason).toMatch(/Rivervale/)
    expect(model.locks[0]?.reason).toMatch(/Chapter 2/)
  })

  it("pins the authoritative current quest step and ignores finished steps", () => {
    const markers = questMarkersFromMemory({
      questProgress: [
        {
          questId: "q_harbor_names_that_fade",
          status: "active",
          currentStepIds: ["trace_buyer"],
          doneStepIds: ["archive_search"],
          branchChoices: {},
          updatedTurn: 4,
        },
      ],
    })
    expect(markers).toHaveLength(1)
    expect(markers[0]?.locationId).toBe("loc_maren_manor")
    expect(markers[0]?.stepId).toBe("trace_buyer")
    expect(markers[0]?.label).toMatch(/lord in the rain|Cael|Manor/i)
  })

  it("draws the locked harbor road to Rivervale and the open quay roads", () => {
    const model = buildMapDrawerModel({}, "loc_harbor_docks")
    const roads = mapRoadsForLocations(model.locations.map((place) => place.id))
    const keys = roads.map(([a, b]) => [a, b].sort().join("|"))
    expect(keys).toContain("loc_harbor_docks|loc_lantern_bridge")
    expect(keys).toContain("loc_harbor_docks|loc_salt_market")
    expect(keys).not.toContain("loc_lantern_bridge|loc_tarnished_flagon")
  })

  it("uses a place plate only when that room has its own art", () => {
    expect(mapDrawerPlateSrc("loc_harbor_docks")).toContain("location-harbor-docks-night.webp")
    expect(mapDrawerPlateSrc("loc_maren_manor")).toContain("location-maren-manor-night.webp")
    expect(mapDrawerPlateSrc("loc_lantern_bridge")).toBeNull()
    expect(mapDrawerPlateSrc("loc_tarnished_flagon")).toBeNull()
  })

  it("opens Rivervale rooms after chapter 2", () => {
    const model = buildMapDrawerModel(
      { questFlags: ["chapter_2_complete"] },
      "loc_harbor_docks",
    )
    expect(model.locks).toEqual([])
    expect(model.locations.map((place) => place.id)).toEqual(
      expect.arrayContaining(["loc_lantern_bridge", "loc_tarnished_flagon"]),
    )
  })
})
