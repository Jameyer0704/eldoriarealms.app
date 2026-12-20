import { describe, expect, it } from "vitest"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import {
  aliasLocationId,
  canonicalLocationId,
  indexExploreScenesByCanonicalId,
  lookupByLocationId,
  lookupExploreScene,
  sameLocationId,
  sliceRegionIdForExploreLocation,
} from "@/lib/world2d/location-id"
import { loadSliceRegion } from "@/lib/world2d/region-loader"

describe("world2d location id adapter", () => {
  const pack = serializeExploreScenesPack()

  it("canonicalizes underscore aliases to hyphenated explore ids", () => {
    expect(canonicalLocationId("loc_harbor_docks")).toBe("loc-harbor-docks")
    expect(canonicalLocationId("loc-harbor-docks")).toBe("loc-harbor-docks")
    expect(canonicalLocationId("loc_lantern_bridge")).toBe("loc-lantern-bridge")
    expect(aliasLocationId("loc-harbor-docks")).toBe("loc_harbor_docks")
    expect(sameLocationId("loc_lantern_bridge", "loc-lantern-bridge")).toBe(true)
  })

  it("looks up pack scenes by hyphenated hub ids and underscore aliases", () => {
    expect(pack.loc_harbor_docks?.locationId).toBe("loc-harbor-docks")
    expect(lookupByLocationId(pack, "loc-harbor-docks")?.locationId).toBe("loc-harbor-docks")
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
