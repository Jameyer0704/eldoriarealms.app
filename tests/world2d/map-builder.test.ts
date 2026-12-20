import { describe, expect, it } from "vitest"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { buildCollisionForRegion, harborDefaultSpawnTiles } from "@/lib/world2d/map-builder"
import { mapObjectPositions } from "@/lib/world2d/map-objects"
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

  it("uses the authored harbor map spawn", () => {
    const json = getRegionJson("harbor_estuary")
    const expected = harborDefaultSpawnTiles()
    expect(expected).toEqual({ tileX: 45, tileY: 28 })
    expect(json.spawns.default).toEqual(expected)
    const loaded = loadSliceRegion("harbor_estuary", sceneMap)
    expect(loaded.spawns.default).toEqual(expected)
  })

  it("keeps the authored Ysra map tile walkable on runtime collision", () => {
    expect(sceneMap.has("loc-harbor-docks")).toBe(true)
    const loaded = loadSliceRegion("harbor_estuary", sceneMap)
    const ysra = mapObjectPositions("harbor_estuary").npcs.find((npc) => npc.name === "ysra-venn")
    expect(ysra).toBeTruthy()
    expect(isWalkableTile(loaded.collision, ysra!.tileX, ysra!.tileY)).toBe(true)
  })

  it("aliases hs-old-press to hs-cask-tap", () => {
    expect(canonicalHotspotId("hs-old-press")).toBe("hs-cask-tap")
  })

  it("builds runtime collision from the Tiled collision layer", () => {
    const json = getRegionJson("harbor_estuary")
    const collision = buildCollisionForRegion(json, sceneMap)
    const walkableCells = collision.walkable.flat().filter(Boolean).length
    expect(collision.cols).toBe(96)
    expect(collision.rows).toBe(54)
    expect(walkableCells).toBeGreaterThan(2000)
  })
})