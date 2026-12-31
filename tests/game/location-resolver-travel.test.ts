import { describe, expect, it } from "vitest"
import { validateExplorePlayerAction } from "@/lib/game/explore/action-validate"
import { neighbors, shortestTravelPath } from "@/lib/game/explore/travel-graph"
import {
  confirmMapArrivalInMemory,
  readExploreTravelWorldState,
  resolveTravel,
} from "@/lib/game/explore/travel-resolve"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { toCanonical, toLegacy } from "@/lib/game/location-id"
import { locationById, resolveLocationId, type LocationId } from "@/lib/game/locations"
import { buildWorld2dWarpRequest } from "@/lib/world2d/dm-handoff"
import { getRegionJson } from "@/lib/world2d/region-loader"

const docks = "loc_harbor_docks" as LocationId
const bridge = "loc_lantern_bridge" as LocationId
const openRoad = { questFlags: { chapter_2_complete: true } }

const idForms = [
  ["loc-harbor-docks", docks],
  ["loc_harbor_docks", docks],
  ["loc-lantern-bridge", bridge],
  ["loc_lantern_bridge", bridge],
  ["Lantern Bridge", bridge],
  ["The Lantern Bridge", bridge],
  ["Rivervale", bridge],
  ["rivervale", bridge],
  ["harbor_estuary", docks],
  ["Harbor Estuary", docks],
] as const

describe("location resolver accepts every travel id form", () => {
  it.each(idForms)("resolves %s to %s", (raw, expected) => {
    expect(resolveLocationId(raw)).toBe(expected)
    expect(locationById(raw as LocationId).id).toBe(expected)
  })

  it("keeps toCanonical and toLegacy as the loc-id converters", () => {
    expect(toCanonical("loc_harbor_docks")).toBe("loc-harbor-docks")
    expect(toLegacy("loc-harbor-docks")).toBe("loc_harbor_docks")
    expect(toCanonical("rivervale")).toBeUndefined()
    expect(toLegacy("harbor_estuary")).toBeUndefined()
  })

  it("still resolves Rivervale rooms instead of the region hub", () => {
    expect(resolveLocationId("Rivervale Quays")).toBe("loc_rivervale_quays")
    expect(resolveLocationId("loc-rivervale-quays")).toBe("loc_rivervale_quays")
  })

  it("commits arrival for the hyphenated Harbor id the warp reports as unknown", () => {
    const arrived = confirmMapArrivalInMemory(
      { world: { currentLocationId: "loc_lantern_bridge" }, scene: { where: "The Lantern Bridge" }, questFlags: ["chapter_2_complete"] },
      "loc-harbor-docks" as LocationId,
    )
    expect(arrived.world).toMatchObject({ currentLocationId: docks })
    expect(String((arrived.scene as { where?: string }).where)).toMatch(/Harbor Docks|Lantern Quay/)
  })

  it("commits arrival when the destination is a region id", () => {
    const toRivervale = confirmMapArrivalInMemory(
      { world: { currentLocationId: docks }, scene: { where: "Harbor Docks" }, questFlags: ["chapter_2_complete"] },
      "rivervale" as LocationId,
    )
    expect(toRivervale.world).toMatchObject({ currentLocationId: bridge })

    const toHarbor = confirmMapArrivalInMemory(
      { world: { currentLocationId: bridge }, scene: { where: "The Lantern Bridge" }, questFlags: ["chapter_2_complete"] },
      "harbor_estuary" as LocationId,
    )
    expect(toHarbor.world).toMatchObject({ currentLocationId: docks })
  })
})

describe("Harbor and Rivervale travel resolves every id form", () => {
  it("walks Harbor Docks to Lantern Bridge when the road is open", () => {
    const memory = { ...openRoad, world: { currentLocationId: docks } }
    const state = readExploreTravelWorldState(memory, "loc-harbor-docks" as LocationId)
    expect(state.currentLocationId).toBe(docks)

    for (const to of ["loc-lantern-bridge", "loc_lantern_bridge", "rivervale", "Rivervale"] as const) {
      const result = resolveTravel(
        { from: "loc-harbor-docks" as LocationId, to: to as LocationId, mode: "walk" },
        state,
        memory,
      )
      expect(result, to).toMatchObject({ ok: true, to: bridge })
    }
  })

  it("walks Lantern Bridge back to Harbor Docks when the road is open", () => {
    const memory = { ...openRoad, world: { currentLocationId: bridge } }
    const state = readExploreTravelWorldState(memory, "loc-lantern-bridge" as LocationId)

    for (const to of ["loc-harbor-docks", "loc_harbor_docks", "harbor_estuary", "Harbor Estuary"] as const) {
      const result = resolveTravel(
        { from: "loc-lantern-bridge" as LocationId, to: to as LocationId, mode: "walk" },
        state,
        memory,
      )
      expect(result, to).toMatchObject({ ok: true, to: docks })
    }
  })

  it("keeps the chapter lock instead of reporting an unknown location", () => {
    const memory = { world: { currentLocationId: docks } }
    const state = readExploreTravelWorldState(memory, "loc-harbor-docks" as LocationId)
    const result = resolveTravel(
      { from: "loc-harbor-docks" as LocationId, to: "loc-lantern-bridge" as LocationId, mode: "walk" },
      state,
      memory,
    )
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.refused).toMatch(/^The road to the Lantern Bridge opens after you finish Chapter 2\.$/)
      expect(result.refused).not.toMatch(/Unknown location/i)
    }
  })

  it("finds the two-way path from hyphenated and region ids", () => {
    expect(neighbors("loc-harbor-docks" as LocationId, openRoad).map((edge) => edge.to)).toContain(bridge)
    expect(neighbors("rivervale" as LocationId, openRoad).map((edge) => edge.to)).toContain(docks)
    expect(
      shortestTravelPath("loc-harbor-docks" as LocationId, "rivervale" as LocationId, openRoad)?.path,
    ).toEqual([docks, bridge])
    expect(
      shortestTravelPath("harbor_estuary" as LocationId, "loc-lantern-bridge" as LocationId, openRoad)?.path,
    ).toEqual([docks, bridge])
  })

  it("accepts the Harbor warp travel request the 2D map submits", () => {
    const pack = serializeExploreScenesPack()
    const harborScene =
      pack.loc_harbor_docks ?? Object.values(pack).find((scene) => scene.locationId === "loc-harbor-docks")
    expect(harborScene).toBeDefined()
    const warp = getRegionJson("harbor_estuary").warps[0]!
    const { request } = buildWorld2dWarpRequest(
      {
        sessionId: "sess-warp",
        clientTurn: 0,
        scene: harborScene!,
        exploreState: parseExploreState({}),
        conditionContext: { time: "afternoon", allowMature: false, questFlags: { chapter_2_complete: true } },
      },
      warp,
      getRegionJson("harbor_estuary"),
    )
    expect(request.locationId).toBe("loc-harbor-docks")
    expect(request.action.target?.id).toBe("loc-lantern-bridge")

    const checked = validateExplorePlayerAction(request, harborScene!, {
      memory: { world: { currentLocationId: "loc_harbor_docks" }, questFlags: { chapter_2_complete: true } },
    })
    expect(checked.ok).toBe(true)
  })

  it("accepts the Rivervale warp door back to the hyphenated Harbor id", () => {
    const pack = serializeExploreScenesPack()
    const bridgeScene =
      pack.loc_lantern_bridge ?? Object.values(pack).find((scene) => scene.locationId === "loc-lantern-bridge")
    expect(bridgeScene).toBeDefined()
    const warp = getRegionJson("rivervale").warps[0]!
    const { request } = buildWorld2dWarpRequest(
      {
        sessionId: "sess-return",
        clientTurn: 1,
        scene: bridgeScene!,
        exploreState: parseExploreState({}),
        conditionContext: { time: "afternoon", allowMature: false, questFlags: { chapter_2_complete: true } },
      },
      warp,
      getRegionJson("rivervale"),
    )
    expect(request.action.verb).toBe("go_through")
    expect(request.action.target?.id).toBe("hs-exit-harbor-docks")

    const checked = validateExplorePlayerAction(request, bridgeScene!, {
      memory: { world: { currentLocationId: "loc_lantern_bridge" }, questFlags: { chapter_2_complete: true } },
    })
    expect(checked.ok).toBe(true)

    const exit = bridgeScene!.exits.find((row) => row.hotspotId === "hs-exit-harbor-docks")
    expect(exit?.to).toBe("loc-harbor-docks")
    const arrived = confirmMapArrivalInMemory(
      { world: { currentLocationId: bridge }, scene: { where: "The Lantern Bridge" }, questFlags: ["chapter_2_complete"] },
      exit!.to as LocationId,
    )
    expect(arrived.world).toMatchObject({ currentLocationId: docks })
  })
})
