import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import {
  collisionForRegion,
  detectEdgeWallRows,
  detectAdjacentBuildingStamps,
  detectGroundCheckerboard,
  detectRepeatedFacadeWalls,
  detectStripePattern,
  validateGeneratedMap,
  validatePathConnectivity,
} from "@/lib/world2d/map-generator"
import { getRegionJson } from "@/lib/world2d/region-loader"

const mapsDir = join(process.cwd(), "public/world/maps")
const MIN_DISTINCT_TILES = 40
const TILE_LAYERS = ["ground", "decor", "collision", "above"] as const

type MapProp = { name: string; value: string | number | boolean }
type MapObject = {
  name: string
  type?: string
  class?: string
  properties?: MapProp[]
}
type TiledMap = {
  width: number
  height: number
  tilesets: Array<{
    name: string
    firstgid: number
    tilecount: number
    source?: string
    tiles?: Array<{ id: number; type?: string; animation?: unknown[] }>
  }>
  layers: Array<{
    name: string
    type: string
    opacity?: number
    data: number[]
    objects?: MapObject[]
  }>
}

function loadMap(file: string): TiledMap {
  return JSON.parse(readFileSync(join(mapsDir, file), "utf8")) as TiledMap
}

function prop(object: MapObject, name: string): string | number | boolean | undefined {
  return object.properties?.find((entry) => entry.name === name)?.value
}

function objectKind(object: MapObject): string {
  return object.type || object.class || ""
}

function tileTypes(map: TiledMap): Map<number, string> {
  const types = new Map<number, string>()
  for (const tileset of map.tilesets) {
    for (const tile of tileset.tiles ?? []) types.set(tileset.firstgid + tile.id, tile.type ?? "")
  }
  return types
}

function contentNpcIds(): Set<string> {
  const ids = new Set<string>()
  const roots = [
    join(process.cwd(), "content/eldoria/locations"),
    join(process.cwd(), "content/eldoria/quests"),
  ]
  const walk = (dir: string) => {
    for (const name of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, name.name)
      if (name.isDirectory()) walk(path)
      else if (name.name.endsWith(".json")) {
        const text = readFileSync(path, "utf8")
        for (const match of text.matchAll(/"(?:npcId|giver_npc_id|refId)":\s*"([^"]+)"/g)) {
          ids.add(match[1]!)
        }
        for (const match of text.matchAll(/"npc_ids":\s*\[([\s\S]*?)\]/g)) {
          for (const id of match[1]!.matchAll(/"([^"]+)"/g)) ids.add(id[1]!)
        }
      }
    }
  }
  for (const root of roots) walk(root)
  return ids
}

describe("world2d region maps", () => {
  for (const regionId of ["harbor_estuary", "rivervale"] as const) {
    it(`${regionId} tmj is embedded, mapped, and collision-aligned`, () => {
      const map = loadMap(`${regionId}.tmj`)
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
      expect(detectStripePattern(map), detectStripePattern(map).join("\n")).toEqual([])
    })
  }

  it("embed every tileset in shipped maps", () => {
    for (const f of readdirSync(mapsDir).filter((n) => n.endsWith(".tmj"))) {
      const map = loadMap(f)
      for (const ts of map.tilesets) {
        expect(ts.source, f).toBeUndefined()
      }
    }
  })

  it("embeds the v1.3 Rivervale append tilesets on region maps", () => {
    for (const regionId of ["harbor_estuary", "rivervale"] as const) {
      const map = loadMap(`${regionId}.tmj`)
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
    const rivervale = loadMap("rivervale.tmj")
    const used = new Set(rivervale.layers.flatMap((layer) => layer.data ?? []))
    expect([...used].some((gid) => gid >= 193)).toBe(true)
  })
})

describe("world2d map layer contract", () => {
  const files = readdirSync(mapsDir).filter((name) => name.endsWith(".tmj"))

  it("ships the harbor, rivervale, and two enterable interiors", () => {
    expect(files).toEqual(
      expect.arrayContaining([
        "harbor_estuary.tmj",
        "rivervale.tmj",
        "lantern_lark.tmj",
        "tarnished_flagon.tmj",
      ]),
    )
    for (const interior of ["lantern_lark.tmj", "tarnished_flagon.tmj"]) {
      const map = loadMap(interior)
      expect(map.width).toBe(32)
      expect(map.height).toBe(18)
    }
  })

  it("gives every map the four tile layers and an objects layer", () => {
    for (const file of files) {
      const map = loadMap(file)
      expect(map.layers.map((layer) => layer.name), file).toEqual([
        ...TILE_LAYERS,
        "objects",
      ])
      for (const name of TILE_LAYERS) {
        const layer = map.layers.find((entry) => entry.name === name)
        expect(layer?.type, `${file}:${name}`).toBe("tilelayer")
        expect(layer?.data?.length, `${file}:${name}`).toBe(map.width * map.height)
      }
      const collision = map.layers.find((layer) => layer.name === "collision")
      expect(collision?.opacity, file).toBe(0)
      const objects = map.layers.find((layer) => layer.name === "objects")
      expect(objects?.type, file).toBe("objectgroup")
      expect(objects?.objects?.length, file).toBeGreaterThan(0)
    }
  })

  it("keeps animated water tiles on the ground layer", () => {
    for (const file of ["harbor_estuary.tmj", "rivervale.tmj"]) {
      const map = loadMap(file)
      const water = map.tilesets.find((tileset) => tileset.name === "water")
      const animated = water?.tiles?.find((tile) => (tile.animation?.length ?? 0) >= 3)
      expect(animated, file).toBeTruthy()
      const ground = map.layers.find((layer) => layer.name === "ground")
      const waterGid = (water?.firstgid ?? 0) + (animated?.id ?? 0)
      expect(ground?.data?.includes(waterGid), file).toBe(true)
    }
  })

  it("blocks water and building bodies on the collision layer", () => {
    for (const file of files) {
      const map = loadMap(file)
      const types = tileTypes(map)
      const ground = map.layers.find((layer) => layer.name === "ground")!.data!
      const decor = map.layers.find((layer) => layer.name === "decor")!.data!
      const above = map.layers.find((layer) => layer.name === "above")!.data!
      const collision = map.layers.find((layer) => layer.name === "collision")!.data!
      const open = new Set<string>()
      for (const object of map.layers.find((layer) => layer.name === "objects")?.objects ?? []) {
        const kind = objectKind(object)
        if (kind === "light" || kind === "ambient") continue
        const x = Number(prop(object, "tile_x"))
        const y = Number(prop(object, "tile_y"))
        open.add(`${x},${y}`)
      }
      for (let i = 0; i < ground.length; i++) {
        const col = i % map.width
        const row = Math.floor(i / map.width)
        if (open.has(`${col},${row}`)) continue
        const groundType = types.get(ground[i] ?? 0) ?? ""
        if (groundType.startsWith("water_") || groundType.startsWith("shore_") || groundType.startsWith("quay_water")) {
          expect(collision[i], `${file} water ${col},${row}`).not.toBe(0)
        }
        for (const gid of [decor[i] ?? 0, above[i] ?? 0]) {
          const type = types.get(gid) ?? ""
          const building =
            type.startsWith("roof_") ||
            type.startsWith("wall_") ||
            type.startsWith("door_") ||
            type.startsWith("window_") ||
            type.startsWith("int_wall") ||
            type.endsWith("_part") ||
            type === "tarnished_flagon" ||
            type === "rivervale_priory" ||
            type === "garden_wall"
          if (building) expect(collision[i], `${file} building ${col},${row}`).not.toBe(0)
        }
      }
    }
  })

  it("resolves every door and travel target to a real map and spawn", () => {
    const maps = new Map(files.map((file) => [file.replace(/\.tmj$/, ""), loadMap(file)]))
    for (const [mapId, map] of maps) {
      const objects = map.layers.find((layer) => layer.name === "objects")?.objects ?? []
      for (const object of objects) {
        const kind = objectKind(object)
        if (kind !== "door" && kind !== "travel") continue
        const targetMap = String(prop(object, "target_map") ?? "")
        const targetSpawn = String(prop(object, "target_spawn") ?? "")
        const dest = maps.get(targetMap)
        expect(dest, `${mapId}:${object.name} -> ${targetMap}`).toBeTruthy()
        const spawns = dest!.layers
          .find((layer) => layer.name === "objects")
          ?.objects?.filter((entry) => objectKind(entry) === "spawn")
          .map((entry) => String(prop(entry, "id") ?? ""))
        expect(spawns, `${mapId}:${object.name} spawn ${targetSpawn}`).toContain(targetSpawn)
      }
    }
  })

  it("places the harbor default spawn at 0.42, 0.66 of the map", () => {
    const map = loadMap("harbor_estuary.tmj")
    const spawn = map.layers
      .find((layer) => layer.name === "objects")
      ?.objects?.find((object) => objectKind(object) === "spawn" && prop(object, "id") === "default")
    expect(spawn).toBeTruthy()
    expect(prop(spawn!, "tile_x")).toBe(Math.floor(0.42 * map.width))
    expect(prop(spawn!, "tile_y")).toBe(Math.floor(0.66 * map.height))
  })

  it("keeps deep water inland and shore tiles only on land-facing edges", () => {
    for (const file of ["harbor_estuary.tmj", "rivervale.tmj"]) {
      const map = loadMap(file)
      const ground = map.layers.find((layer) => layer.name === "ground")!.data
      const water = new Set<number>()
      for (let gid = 41; gid <= 60; gid++) water.add(gid)
      const isWater = (col: number, row: number) => {
        if (col < 0 || row < 0 || col >= map.width || row >= map.height) return true
        return water.has(ground[row * map.width + col] ?? 0)
      }
      for (let row = 0; row < map.height; row++) {
        for (let col = 0; col < map.width; col++) {
          const gid = ground[row * map.width + col] ?? 0
          if (!water.has(gid)) continue
          const land =
            !isWater(col, row - 1) ||
            !isWater(col, row + 1) ||
            !isWater(col - 1, row) ||
            !isWater(col + 1, row)
          if (!land) expect(gid, `${file} interior ${col},${row}`).toBe(41)
          if (gid >= 45 && gid <= 56) expect(land, `${file} shore ${col},${row}`).toBe(true)
        }
      }
    }
    const rivervale = loadMap("rivervale.tmj")
    const ground = rivervale.layers.find((layer) => layer.name === "ground")!.data
    expect(ground[10 * rivervale.width + 23]).toBe(41)
    expect(ground[10 * rivervale.width + 20]).toBe(48)
    expect(ground[10 * rivervale.width + 27]).toBe(47)
  })

  it("rejects checker and stripe fills", () => {
    for (const file of files) {
      const map = loadMap(file)
      expect(detectStripePattern(map), file).toEqual([])
      const ground = map.layers.find((layer) => layer.name === "ground")?.data ?? []
      for (let row = 0; row < map.height - 1; row++) {
        for (let col = 0; col < map.width - 1; col++) {
          const a = ground[row * map.width + col] ?? 0
          const b = ground[row * map.width + col + 1] ?? 0
          const c = ground[(row + 1) * map.width + col] ?? 0
          const d = ground[(row + 1) * map.width + col + 1] ?? 0
          if (a && b && a === d && b === c && a !== b) {
            throw new Error(`${file} checker ${col},${row} ${a}/${b}`)
          }
        }
      }
      if (map.width === 96 && map.height === 54) {
        expect(detectGroundCheckerboard(map), file).toEqual([])
      }
    }
  })

  it("uses canonical hyphenated hotspot and location ids from shipped content", () => {
    const hotspotIds = new Set<string>()
    const locationIds = new Set<string>()
    const walk = (dir: string) => {
      for (const name of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, name.name)
        if (name.isDirectory()) walk(path)
        else if (name.name.endsWith(".json")) {
          const text = readFileSync(path, "utf8")
          for (const match of text.matchAll(/"id":\s*"(hs-[^"]+)"/g)) hotspotIds.add(match[1]!)
          for (const match of text.matchAll(/"id":\s*"(loc-[^"]+)"/g)) locationIds.add(match[1]!)
        }
      }
    }
    walk(join(process.cwd(), "content/eldoria/locations"))
    expect(hotspotIds.has("hs-npc-ysra-venn")).toBe(true)
    for (const file of files) {
      const map = loadMap(file)
      const objects = map.layers.find((layer) => layer.name === "objects")?.objects ?? []
      for (const object of objects) {
        const hotspotId = prop(object, "hotspot_id")
        if (typeof hotspotId === "string") {
          expect(hotspotId.includes("_"), `${file}:${hotspotId}`).toBe(false)
          expect(hotspotIds.has(hotspotId), `${file}:${hotspotId}`).toBe(true)
        }
        for (const key of ["location_id", "target_location_id"]) {
          const locationId = prop(object, key)
          if (typeof locationId === "string") {
            expect(locationId.startsWith("loc-"), `${file}:${locationId}`).toBe(true)
            expect(locationIds.has(locationId), `${file}:${locationId}`).toBe(true)
          }
        }
      }
    }
    const harbor = loadMap("harbor_estuary.tmj")
    const harborHotspots = harbor.layers
      .find((layer) => layer.name === "objects")
      ?.objects?.map((object) => prop(object, "hotspot_id"))
    expect(harborHotspots).toContain("hs-npc-ysra-venn")
  })

  it("uses npc ids that exist in content", () => {
    const known = contentNpcIds()
    for (const file of files) {
      const map = loadMap(file)
      const objects = map.layers.find((layer) => layer.name === "objects")?.objects ?? []
      for (const object of objects) {
        const kind = objectKind(object)
        if (kind !== "npc" && kind !== "quest_giver") continue
        const npcId = String(prop(object, "npc_id") ?? "")
        expect(known.has(npcId), `${file}:${npcId}`).toBe(true)
        if (kind === "npc") {
          expect(["idle", "wander", "patrol"]).toContain(prop(object, "behavior"))
          expect(typeof prop(object, "sprite")).toBe("string")
          expect(typeof prop(object, "radius_tiles")).toBe("number")
          expect(typeof prop(object, "path")).toBe("string")
        }
      }
    }
  })
})
