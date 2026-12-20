import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import {
  collisionForRegion,
  detectEdgeWallRows,
  detectAdjacentBuildingStamps,
  detectGroundCheckerboard,
  detectRepeatedFacadeWalls,
  validateGeneratedMap,
  validatePathConnectivity,
} from "@/lib/world2d/map-generator"
import { getRegionJson } from "@/lib/world2d/region-loader"

const mapsDir = join(process.cwd(), "public/world/maps")
const MIN_DISTINCT_TILES = 40

describe("world2d region maps", () => {
  for (const regionId of ["harbor_estuary", "rivervale"] as const) {
    it(`${regionId} tmj is embedded, mapped, and collision-aligned`, () => {
      const map = JSON.parse(
        readFileSync(join(mapsDir, `${regionId}.tmj`), "utf8"),
      ) as {
        tilesets: unknown[]
        layers: Array<{ name: string; data: number[] }>
      }
      const regionJson = getRegionJson(regionId)
      const walkable = collisionForRegion(regionId)
      const errors = validateGeneratedMap(regionJson, map, walkable, MIN_DISTINCT_TILES)
      expect(errors, errors.join("\n")).toEqual([])
      expect(detectEdgeWallRows(map), detectEdgeWallRows(map).join("\n")).toEqual([])
      expect(
        validatePathConnectivity(walkable, regionJson),
        validatePathConnectivity(walkable, regionJson).join("\n"),
      ).toEqual([])
      expect(detectGroundCheckerboard(map), detectGroundCheckerboard(map).join("\n")).toEqual([])
      expect(
        detectRepeatedFacadeWalls(map),
        detectRepeatedFacadeWalls(map).join("\n"),
      ).toEqual([])
      expect(
        detectAdjacentBuildingStamps(map),
        detectAdjacentBuildingStamps(map).join("\n"),
      ).toEqual([])
    })
  }

  it("embed every tileset in shipped maps", () => {
    for (const f of readdirSync(mapsDir).filter((n) => n.endsWith(".tmj"))) {
      const map = JSON.parse(readFileSync(join(mapsDir, f), "utf8")) as {
        tilesets: Record<string, unknown>[]
      }
      for (const ts of map.tilesets) {
        expect(ts.source, f).toBeUndefined()
      }
    }
  })

  it("embeds the v1.3 Rivervale append tilesets on region maps", () => {
    for (const regionId of ["harbor_estuary", "rivervale"] as const) {
      const map = JSON.parse(readFileSync(join(mapsDir, `${regionId}.tmj`), "utf8")) as {
        tilesets: Array<{ name: string; tilecount: number; firstgid: number }>
        layers: Array<{ name: string; data: number[] }>
      }
      const names = map.tilesets.map((ts) => ts.name)
      expect(names).toEqual([
        "terrain",
        "water",
        "buildings",
        "props",
        "interiors",
        "decals",
        "terrain-rivervale-append",
        "buildings-rivervale-append-1",
        "buildings-rivervale-append-2",
      ])
      expect(map.tilesets.find((ts) => ts.name === "props")?.tilecount).toBe(48)
      expect(map.tilesets.find((ts) => ts.name === "props")?.firstgid).toBe(101)
      expect(map.tilesets.find((ts) => ts.name === "decals")?.firstgid).toBe(161)
    }
    const rivervale = JSON.parse(readFileSync(join(mapsDir, "rivervale.tmj"), "utf8")) as {
      layers: Array<{ data: number[] }>
    }
    const used = new Set(rivervale.layers.flatMap((layer) => layer.data))
    expect([...used].some((gid) => gid >= 193)).toBe(true)
  })
})