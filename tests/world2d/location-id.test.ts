import { describe, expect, it } from "vitest"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import {
  canonicalExploreLocationId,
  indexExploreScenesByCanonicalId,
  lookupExploreScene,
  sliceRegionIdForExploreLocation,
} from "@/lib/world2d/player/location-id"
import { loadSliceRegion } from "@/lib/world2d/region-loader"

describe("world2d location id canonicalization", () => {
  const pack = serializeExploreScenesPack()

  it("canonicalizes underscore aliases to hyphenated explore ids", () => {
    expect(canonicalExploreLocationId("loc_harbor_docks")).toBe("loc-harbor-docks")
    expect(canonicalExploreLocationId("loc-harbor-docks")).toBe("loc-harbor-docks")
    expect(canonicalExploreLocationId("loc_lantern_bridge")).toBe("loc-lantern-bridge")
  })

  it("looks up pack scenes by hyphenated hub ids and underscore aliases", () => {
    expect(pack.loc_harbor_docks?.locationId).toBe("loc-harbor-docks")
    expect(lookupExploreScene(pack, "loc-harbor-docks")?.locationId).toBe("loc-harbor-docks")
    expect(lookupExploreScene(pack, "loc_harbor_docks")?.locationId).toBe("loc-harbor-docks")
    expect(lookupExploreScene(pack, "loc-lantern-bridge")?.locationId).toBe("loc-lantern-bridge")
    expect(lookupExploreScene(pack, "loc_lantern_bridge")?.locationId).toBe("loc-lantern-bridge")
  })

  it("picks Rivervale for lantern-bridge and Harbor for the docks", () => {
    expect(sliceRegionIdForExploreLocation("loc-harbor-docks")).toBe("harbor_estuary")
    expect(sliceRegionIdForExploreLocation("loc_harbor_docks")).toBe("harbor_estuary")
    expect(sliceRegionIdForExploreLocation("loc-lantern-bridge")).toBe("rivervale")
    expect(sliceRegionIdForExploreLocation("loc_lantern_bridge")).toBe("rivervale")
    expect(sliceRegionIdForExploreLocation("loc-lantern-lark")).toBe("harbor_estuary")
  })

  it("loads Rivervale hub hotspots from a canonical scene index", () => {
    const sceneMap = indexExploreScenesByCanonicalId(pack)
    expect(sceneMap.has("loc-lantern-bridge")).toBe(true)
    const rivervale = loadSliceRegion("rivervale", sceneMap)
    expect(rivervale.hubLocationId).toBe("loc-lantern-bridge")
    expect(rivervale.hotspots.length).toBeGreaterThan(0)
    expect(rivervale.hotspots.every((h) => h.locationId === "loc-lantern-bridge")).toBe(true)
    const harbor = lookupExploreScene(pack, "loc-harbor-docks")
    const hub = lookupExploreScene(pack, rivervale.hubLocationId)
    expect(hub?.locationId).toBe("loc-lantern-bridge")
    expect(hub?.locationId).not.toBe(harbor?.locationId)
  })
})
