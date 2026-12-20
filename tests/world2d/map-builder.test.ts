import { describe, expect, it } from "vitest"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { buildCollisionForRegion, harborDefaultSpawnTiles } from "@/lib/world2d/map-builder"
import { buildSceneMapFromPack, getRegionJson, loadSliceRegion } from "@/lib/world2d/region-loader"
import { isWalkableTile } from "@/lib/world2d/collision-grid"
import { canonicalHotspotId } from "@/lib/world2d/hotspot-ids"

describe("world2d map-builder", () => {
  const pack = serializeExploreScenesPack()
  const sceneMap = buildSceneMapFromPack(pack)

  it("loads harbor and rivervale regions with walkable spawns and warps", () => {
    for (const regionId of ["harbor_estuary", "rivervale"] as const) {
      const loaded = loadSliceRegion(regionId, sceneMap)
      expect(loaded.width).toBe(96)
      expect(loaded.height).toBe(54)
      for (const spawn of Object.values(loaded.spawns)) {
        expect(isWalkableTile(loaded.collision, spawn.tileX, spawn.tileY)).toBe(true)
      }
      for (const warp of loaded.warps) {
        expect(isWalkableTile(loaded.collision, warp.tileX, warp.tileY)).toBe(true)
      }
    }
  })

  it("uses designer harbor spawn (0.42, 0.66) on the hub chunk", () => {
    const json = getRegionJson("harbor_estuary")
    const expected = harborDefaultSpawnTiles(1, 1)
    expect(json.spawns.default).toEqual(expected)
  })

  it("maps shipped harbor hotspot ids onto the region grid", () => {
    expect(sceneMap.has("loc-harbor-docks")).toBe(true)
    const loaded = loadSliceRegion("harbor_estuary", sceneMap)
    expect(loaded.hotspots.length).toBeGreaterThan(3)
    const ysra = loaded.hotspots.find((h) => h.hotspotId === "hs-ysra")
    expect(ysra).toBeTruthy()
    expect(isWalkableTile(loaded.collision, ysra!.standTileX, ysra!.standTileY)).toBe(true)
  })

  it("aliases hs-old-press to hs-cask-tap", () => {
    expect(canonicalHotspotId("hs-old-press")).toBe("hs-cask-tap")
  })

  it("stamps a 32x18 chunk into the 96x54 region collision", () => {
    const json = getRegionJson("harbor_estuary")
    const collision = buildCollisionForRegion(json, sceneMap)
    const walkableCells = collision.walkable.flat().filter(Boolean).length
    expect(walkableCells).toBeGreaterThan(80)
    expect(walkableCells).toBeLessThan(400)
  })
})