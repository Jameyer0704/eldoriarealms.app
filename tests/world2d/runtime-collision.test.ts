import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { isWalkableTile } from "@/lib/world2d/collision-grid"
import { resolveRuntimeCollision, type TiledMapJson } from "@/lib/world2d/player/map-contract"
import { buildSceneMapFromPack, loadSliceRegion } from "@/lib/world2d/region-loader"

function loadMap(regionId: "harbor_estuary" | "rivervale"): TiledMapJson {
  return JSON.parse(
    readFileSync(path.join(process.cwd(), "public/world/maps", `${regionId}.tmj`), "utf8"),
  ) as TiledMapJson
}

function occupiedTiles(map: TiledMapJson, layerName: string): Array<{ col: number; row: number }> {
  const layer = map.layers.find((entry) => entry.name === layerName)
  const tiles: Array<{ col: number; row: number }> = []
  if (!layer?.data) return tiles
  for (let row = 0; row < map.height; row++) {
    for (let col = 0; col < map.width; col++) {
      if ((layer.data[row * map.width + col] ?? 0) !== 0) tiles.push({ col, row })
    }
  }
  return tiles
}

describe("world2d runtime collision", () => {
  const scenes = buildSceneMapFromPack(serializeExploreScenesPack())

  it("blocks Harbor water tile (38,30) even when the region cell is open", () => {
    const map = loadMap("harbor_estuary")
    const region = loadSliceRegion("harbor_estuary", scenes)
    const openRegion = {
      ...region.collision,
      walkable: region.collision.walkable.map((row) => [...row]),
    }
    openRegion.walkable[30]![38] = true
    const collision = resolveRuntimeCollision(map, openRegion)
    expect(isWalkableTile(collision, 38, 30)).toBe(false)
  })

  it("blocks every Harbor and Rivervale collision-layer tile", () => {
    for (const regionId of ["harbor_estuary", "rivervale"] as const) {
      const map = loadMap(regionId)
      const region = loadSliceRegion(regionId, scenes)
      const collision = resolveRuntimeCollision(map, region.collision)
      const blocked = occupiedTiles(map, "collision")
      expect(blocked.length).toBeGreaterThan(0)
      for (const tile of blocked) {
        expect(
          isWalkableTile(collision, tile.col, tile.row),
          `${regionId} collision ${tile.col},${tile.row}`,
        ).toBe(false)
      }
    }
  })

  it("keeps spawn and warp tiles walkable when a prop sits on the travel point", () => {
    for (const regionId of ["harbor_estuary", "rivervale"] as const) {
      const map = loadMap(regionId)
      const region = loadSliceRegion(regionId, scenes)
      const keep = [
        ...Object.values(region.spawns),
        ...region.warps.map((warp) => ({ tileX: warp.tileX, tileY: warp.tileY })),
      ]
      const collision = resolveRuntimeCollision(map, region.collision, keep)
      for (const tile of keep) {
        expect(
          isWalkableTile(collision, tile.tileX, tile.tileY),
          `${regionId} ${tile.tileX},${tile.tileY}`,
        ).toBe(true)
      }
    }
  })

  it("uses the Tiled collision layer and ignores decorative prop footprints", () => {
    const region = {
      cols: 2,
      rows: 1,
      walkable: [[true, true]],
    }
    const collision = resolveRuntimeCollision(
      {
        width: 2,
        height: 1,
        tilewidth: 32,
        tileheight: 32,
        tilesets: [],
        layers: [
          { name: "ground", type: "tilelayer", width: 2, height: 1, data: [1, 1] },
          { name: "collision", type: "tilelayer", width: 2, height: 1, data: [9, 0] },
          { name: "props", type: "tilelayer", width: 2, height: 1, data: [0, 101] },
        ],
      },
      region,
    )
    expect(collision.walkable[0]).toEqual([false, true])
  })

  it("blocks legacy prop footprints when the map has no collision layer", () => {
    const region = {
      cols: 2,
      rows: 1,
      walkable: [[true, true]],
    }
    const collision = resolveRuntimeCollision(
      {
        width: 2,
        height: 1,
        tilewidth: 32,
        tileheight: 32,
        tilesets: [],
        layers: [
          { name: "ground", type: "tilelayer", width: 2, height: 1, data: [1, 1] },
          { name: "props", type: "tilelayer", width: 2, height: 1, data: [0, 101] },
        ],
      },
      region,
    )
    expect(collision.walkable[0]).toEqual([true, false])
  })
})
