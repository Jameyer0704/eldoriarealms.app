import { readFileSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import sharp from "sharp"
import { canonicalContentHotspotId, canonicalLocationId } from "@/lib/game/location-id"
import {
  detectAdjacentBuildingStamps,
  detectDominantGroundFill,
  detectEmptyGround,
  detectGroundCheckerboard,
  detectIdenticalRegionMaps,
  detectMissingCollision,
  detectRepeatedFacadeWalls,
  detectRivervaleRiver,
  detectStripePattern,
} from "@/lib/world2d/map-generator"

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
    columns: number
    tilewidth: number
    tileheight: number
    margin?: number
    spacing?: number
    image: string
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

async function groundRowLuminance(map: TiledMap): Promise<number[]> {
  const images = new Map<string, { data: Buffer; width: number; channels: number }>()
  const luma = new Map<number, number>()
  for (const tileset of map.tilesets) {
    const rel = tileset.image.replace(/^\//, "")
    let image = images.get(tileset.name)
    if (!image) {
      const decoded = await sharp(join(process.cwd(), "public", rel)).ensureAlpha().raw().toBuffer({
        resolveWithObject: true,
      })
      image = { data: decoded.data, width: decoded.info.width, channels: decoded.info.channels }
      images.set(tileset.name, image)
    }
    for (let id = 0; id < tileset.tilecount; id++) {
      const col = id % tileset.columns
      const row = Math.floor(id / tileset.columns)
      const x0 = (tileset.margin ?? 0) + col * (tileset.tilewidth + (tileset.spacing ?? 0))
      const y0 = (tileset.margin ?? 0) + row * (tileset.tileheight + (tileset.spacing ?? 0))
      let sum = 0
      let count = 0
      for (let y = 0; y < tileset.tileheight; y++) {
        for (let x = 0; x < tileset.tilewidth; x++) {
          const i = ((y0 + y) * image.width + (x0 + x)) * image.channels
          if ((image.data[i + 3] ?? 0) < 16) continue
          sum += ((image.data[i] ?? 0) + (image.data[i + 1] ?? 0) + (image.data[i + 2] ?? 0)) / 3
          count++
        }
      }
      luma.set(tileset.firstgid + id, count ? sum / count : 0)
    }
  }
  const ground = map.layers.find((layer) => layer.name === "ground")?.data ?? []
  const rows: number[] = []
  for (let row = 0; row < map.height; row++) {
    let sum = 0
    for (let col = 0; col < map.width; col++) {
      sum += luma.get(ground[row * map.width + col] ?? 0) ?? 0
    }
    rows.push(sum / map.width)
  }
  return rows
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
    it(`${regionId} tmj is embedded, mapped, and collision-aligned`, async () => {
      const map = loadMap(`${regionId}.tmj`)
      expect(map.tilesets.every((tileset) => tileset.source === undefined)).toBe(true)
      const used = new Set(map.layers.flatMap((layer) => layer.data ?? []).filter(Boolean))
      expect(used.size).toBeGreaterThanOrEqual(MIN_DISTINCT_TILES)
      expect(detectEmptyGround(map), detectEmptyGround(map).join("\n")).toEqual([])
      expect(detectMissingCollision(map), detectMissingCollision(map).join("\n")).toEqual([])
      const rowLuma = await groundRowLuminance(map)
      const darkRows = rowLuma
        .map((avg, row) => (avg < 50 ? `ground_black_band:${row}:${avg.toFixed(1)}` : ""))
        .filter(Boolean)
      expect(darkRows, darkRows.join("\n")).toEqual([])
      expect(detectDominantGroundFill(map), detectDominantGroundFill(map).join("\n")).toEqual([])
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

  it("keeps Rivervale's river continuous and distinct from Harbor", () => {
    const rivervale = loadMap("rivervale.tmj")
    const harbor = loadMap("harbor_estuary.tmj")
    expect(detectRivervaleRiver(rivervale), detectRivervaleRiver(rivervale).join("\n")).toEqual([])
    expect(
      detectIdenticalRegionMaps(harbor, rivervale),
      detectIdenticalRegionMaps(harbor, rivervale).join("\n"),
    ).toEqual([])
  })

  it("keeps shipped world assets under 250 KB", () => {
    const roots = [
      join(process.cwd(), "public/world/maps"),
      join(process.cwd(), "public/world/tilesets/v1.4/rivervale-harbor"),
      join(process.cwd(), "public/world/tilesets/v1.5/rivervale-harbor"),
    ]
    for (const dir of roots) {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name)
        if (!statSync(path).isFile()) continue
        expect(statSync(path).size, name).toBeLessThan(250 * 1024)
      }
    }
  })

  it("embed every tileset in shipped maps", () => {
    for (const f of readdirSync(mapsDir).filter((n) => n.endsWith(".tmj"))) {
      const map = loadMap(f)
      for (const ts of map.tilesets) {
        expect(ts.source, f).toBeUndefined()
      }
    }
  })

  it("embeds the v1.4 append tilesets and v1.5 curved shores on region maps", () => {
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
        "props-rivervale-append",
        "tiles-v1.4-extras",
        "shore-v1.5-1",
        "shore-v1.5-2",
        "shore-v1.5-3",
        "shore-v1.5-4",
        "shore-v1.5-5",
      ])
      expect(map.tilesets.find((ts) => ts.name === "props")?.tilecount).toBe(32)
      expect(map.tilesets.find((ts) => ts.name === "props")?.firstgid).toBe(101)
      expect(map.tilesets.find((ts) => ts.name === "decals")?.firstgid).toBe(145)
      expect(map.tilesets.find((ts) => ts.name === "tiles-v1.4-extras")?.firstgid).toBe(265)
      expect(map.tilesets.find((ts) => ts.name === "shore-v1.5-1")?.firstgid).toBe(289)
      expect(map.tilesets.find((ts) => ts.name === "shore-v1.5-5")?.firstgid).toBe(545)
      expect(map.tilesets.find((ts) => ts.name === "shore-v1.5-1")?.image).toBe(
        "/world/tilesets/v1.5/rivervale-harbor/shore-v1.5-1.png",
      )
    }
    const rivervale = loadMap("rivervale.tmj")
    const used = new Set(rivervale.layers.flatMap((layer) => layer.data ?? []))
    expect([...used].some((gid) => gid >= 177)).toBe(true)
    expect([...used].some((gid) => gid >= 289)).toBe(true)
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

  it("keys region objects by unique names", () => {
    for (const file of ["harbor_estuary.tmj", "rivervale.tmj"]) {
      const map = loadMap(file)
      const names = (map.layers.find((layer) => layer.name === "objects")?.objects ?? []).map(
        (object) => object.name,
      )
      expect(names.every((name) => name.length > 0), file).toBe(true)
      expect(new Set(names).size, file).toBe(names.length)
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
        const waterGround =
          groundType.startsWith("water_") ||
          groundType.startsWith("shore_sand_") ||
          groundType.startsWith("quay_water") ||
          groundType.endsWith("_water")
        if (waterGround) {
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

  it("places the harbor default spawn on the authored quay tile", () => {
    const map = loadMap("harbor_estuary.tmj")
    const spawn = map.layers
      .find((layer) => layer.name === "objects")
      ?.objects?.find((object) => objectKind(object) === "spawn" && prop(object, "id") === "default")
    expect(spawn).toBeTruthy()
    expect(prop(spawn!, "tile_x")).toBe(45)
    expect(prop(spawn!, "tile_y")).toBe(28)
    const collision = map.layers.find((layer) => layer.name === "collision")!.data
    expect(collision[28 * map.width + 45]).toBe(0)
  })

  it("keeps every region object reachable from the default spawn", () => {
    for (const file of ["harbor_estuary.tmj", "rivervale.tmj"]) {
      const map = loadMap(file)
      const collision = map.layers.find((layer) => layer.name === "collision")!.data
      const objects = map.layers.find((layer) => layer.name === "objects")?.objects ?? []
      const spawn = objects.find((object) => objectKind(object) === "spawn" && prop(object, "id") === "default")
      expect(spawn, file).toBeTruthy()
      const startX = Number(prop(spawn!, "tile_x"))
      const startY = Number(prop(spawn!, "tile_y"))
      const seen = new Set<string>([`${startX},${startY}`])
      const queue = [[startX, startY]]
      while (queue.length) {
        const [col, row] = queue.pop()!
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nextCol = col + dc
          const nextRow = row + dr
          const key = `${nextCol},${nextRow}`
          if (nextCol < 0 || nextRow < 0 || nextCol >= map.width || nextRow >= map.height) continue
          if (seen.has(key) || collision[nextRow * map.width + nextCol]) continue
          seen.add(key)
          queue.push([nextCol, nextRow])
        }
      }
      for (const object of objects) {
        const kind = objectKind(object)
        if (kind === "light" || kind === "ambient") continue
        const key = `${Number(prop(object, "tile_x"))},${Number(prop(object, "tile_y"))}`
        expect(seen.has(key), `${file}:${object.name} ${key}`).toBe(true)
      }
    }
  })

  it("rejects checker and stripe fills", () => {
    for (const file of files) {
      const map = loadMap(file)
      expect(detectEmptyGround(map), `${file} ${detectEmptyGround(map).join("\n")}`).toEqual([])
      expect(detectDominantGroundFill(map), file).toEqual([])
      expect(detectStripePattern(map), file).toEqual([])
      const ground = map.layers.find((layer) => layer.name === "ground")?.data ?? []
      let checkers = 0
      for (let row = 0; row < map.height - 1; row++) {
        for (let col = 0; col < map.width - 1; col++) {
          const a = ground[row * map.width + col] ?? 0
          const b = ground[row * map.width + col + 1] ?? 0
          const c = ground[(row + 1) * map.width + col] ?? 0
          const d = ground[(row + 1) * map.width + col + 1] ?? 0
          if (a && b && a === d && b === c && a !== b) checkers++
        }
      }
      const windows = Math.max(1, (map.width - 1) * (map.height - 1))
      expect(checkers, `${file} checker pairs`).toBeLessThanOrEqual(Math.max(12, Math.floor(windows * 0.08)))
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
          const canonical = canonicalContentHotspotId(hotspotId)
          expect(canonical.includes("_"), `${file}:${hotspotId}`).toBe(false)
          expect(hotspotIds.has(canonical), `${file}:${hotspotId}`).toBe(true)
        }
        for (const key of ["location_id", "target_location_id"]) {
          const locationId = prop(object, key)
          if (typeof locationId === "string") {
            const canonical = canonicalLocationId(locationId)
            expect(canonical.startsWith("loc-"), `${file}:${locationId}`).toBe(true)
            expect(locationIds.has(canonical), `${file}:${locationId}`).toBe(true)
          }
        }
      }
    }
    const harbor = loadMap("harbor_estuary.tmj")
    const harborHotspots = harbor.layers
      .find((layer) => layer.name === "objects")
      ?.objects?.map((object) => prop(object, "hotspot_id"))
    expect(harborHotspots).toContain("hs-npc-ysra-venn")
    expect(canonicalLocationId("loc_harbor_docks")).toBe("loc-harbor-docks")
    expect(canonicalContentHotspotId("hs-ysra")).toBe("hs-npc-ysra-venn")
  })

  it("ships objects-v1 sprites and anims under 250 KB", () => {
    const dir = join(process.cwd(), "public/world/objects/v1")
    for (const name of [
      "obj-door-wood.png",
      "obj-chest-oak.png",
      "obj-signpost.png",
      "obj-moored-boat.png",
      "obj-lantern-post.png",
      "objects-v1-anims.json",
    ]) {
      expect(statSync(join(dir, name)).size, name).toBeLessThan(250 * 1024)
    }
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
