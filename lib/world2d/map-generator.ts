import { readFileSync } from "node:fs"
import { join } from "node:path"
import { REGION_COLS, REGION_ROWS, SCENE_COLS, SCENE_ROWS } from "@/lib/world2d/constants"
import { getRegionJson } from "@/lib/world2d/region-loader"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { buildSceneMapFromPack } from "@/lib/world2d/region-loader"
import { buildCollisionForRegion } from "@/lib/world2d/map-builder"
import type { ExploreScene } from "@/lib/game/explore/schema"
import type { WorldRegionJson } from "@/lib/world2d/types"

const G = {
  terrain: (id: number) => id + 1,
  water: (id: number) => 41 + id,
  buildings: (id: number) => 61 + id,
  props: (id: number) => 101 + id,
  decals: (id: number) => 145 + id,
} as const

type Layers = {
  ground: number[]
  water_and_edges: number[]
  buildings: number[]
  decals: number[]
  props: number[]
  shadows_and_decals: number[]
}

function emptyLayers(): Layers {
  const size = REGION_COLS * REGION_ROWS
  const blank = () => Array.from({ length: size }, () => 0)
  return {
    ground: blank(),
    water_and_edges: blank(),
    buildings: blank(),
    decals: blank(),
    props: blank(),
    shadows_and_decals: blank(),
  }
}

function idx(col: number, row: number): number {
  return row * REGION_COLS + col
}

function setTile(layers: Layers, layer: keyof Layers, col: number, row: number, gid: number) {
  if (col < 0 || row < 0 || col >= REGION_COLS || row >= REGION_ROWS) return
  layers[layer][idx(col, row)] = gid
}

function readWalkable(scene: ExploreScene): string[] {
  return scene.walkable ?? []
}

function isWalkCell(walkable: string[], col: number, row: number): boolean {
  return walkable[row]?.[col] === "."
}

function neighborsWalkable(walkable: string[], col: number, row: number): number {
  let n = 0
  for (const [dc, dr] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ]) {
    if (isWalkCell(walkable, col + dc, row + dr)) n++
  }
  return n
}

export function loadEmbeddedTilesetsFromSample(): unknown[] {
  const samplePath = join(process.cwd(), "public/world/maps/harbor-street-sample.tmj")
  const sample = JSON.parse(readFileSync(samplePath, "utf8")) as { tilesets: unknown[] }
  return sample.tilesets.map((ts) => {
    const tileset = { ...(ts as Record<string, unknown>) }
    if (typeof tileset.image === "string") {
      tileset.image = tileset.image.replace(
        /^\.\.\/tilesets\//,
        "/world/tilesets/",
      )
    }
    delete tileset.source
    return tileset
  })
}

function stampSampleOntoRegion(
  layers: Layers,
  sampleRelPath: string,
  baseCol: number,
  baseRow: number,
) {
  const samplePath = join(process.cwd(), sampleRelPath)
  const sample = JSON.parse(readFileSync(samplePath, "utf8")) as {
    width: number
    height: number
    layers: Array<{ name: string; data: number[] }>
  }
  const layerMap: Record<string, keyof Layers> = {
    ground: "ground",
    water_and_edges: "water_and_edges",
    buildings: "buildings",
    decals: "decals",
    props: "props",
    shadows_and_decals: "shadows_and_decals",
  }
  for (const layer of sample.layers) {
    const target = layerMap[layer.name]
    if (!target) continue
    for (let row = 0; row < sample.height; row++) {
      for (let col = 0; col < sample.width; col++) {
        const gid = layer.data[row * sample.width + col] ?? 0
        if (gid) setTile(layers, target, baseCol + col, baseRow + row, gid)
      }
    }
  }
}

function paintHarborHub(
  layers: Layers,
  scene: ExploreScene,
  chunkX: number,
  chunkY: number,
) {
  const baseCol = chunkX * SCENE_COLS
  const baseRow = chunkY * SCENE_ROWS
  stampSampleOntoRegion(layers, "public/world/maps/harbor-street-sample.tmj", baseCol + 4, baseRow + 2)

  const walkable = readWalkable(scene)
  for (let row = 0; row < SCENE_ROWS; row++) {
    for (let col = 0; col < SCENE_COLS; col++) {
      const rc = baseCol + col
      const rr = baseRow + row
      const walk = isWalkCell(walkable, col, row)

      if (!walk) {
        const nearWater =
          row >= 12 || (col >= 22 && row >= 7) || neighborsWalkable(walkable, col, row) >= 2
        if (nearWater && row >= 8) {
          setTile(layers, "water_and_edges", rc, rr, G.water(0))
          setTile(layers, "ground", rc, rr, G.terrain(4))
        }
        continue
      }

      if (row >= 11) {
        setTile(layers, "ground", rc, rr, G.terrain(6 + (col % 2)))
      } else if (col >= 7 && col <= 12 && row >= 6) {
        setTile(layers, "ground", rc, rr, G.terrain(3))
      }
    }
  }

  // Lantern & Lark (tavern) footprint near hs-door-lark
  const tavernCol = baseCol + 9
  const tavernRow = baseRow + 4
  const tavernTiles: Array<[number, number, number]> = [
    [0, 0, G.buildings(5)],
    [1, 0, G.buildings(1)],
    [2, 0, G.buildings(6)],
    [0, 1, G.buildings(16)],
    [1, 1, G.buildings(19)],
    [2, 1, G.buildings(18)],
    [0, 2, G.buildings(16)],
    [1, 2, G.buildings(20)],
    [2, 2, G.buildings(18)],
    [0, 3, G.buildings(23)],
    [1, 3, G.buildings(23)],
    [2, 3, G.buildings(23)],
  ]
  for (const [dc, dr, gid] of tavernTiles) {
    setTile(layers, "buildings", tavernCol + dc, tavernRow + dr, gid)
  }
  setTile(layers, "decals", tavernCol + 1, tavernRow, G.decals(1))
  setTile(layers, "decals", tavernCol + 1, tavernRow + 1, G.decals(26))

  // Rope seller stall (hs-rope-seller)
  setTile(layers, "props", baseCol + 24, baseRow + 10, G.props(14))
  setTile(layers, "props", baseCol + 25, baseRow + 10, G.props(15))
  setTile(layers, "props", baseCol + 24, baseRow + 11, G.props(20))
  setTile(layers, "props", baseCol + 25, baseRow + 11, G.props(21))

  // Dock crates (hs-crates)
  setTile(layers, "props", baseCol + 4, baseRow + 11, G.props(28))
  setTile(layers, "props", baseCol + 5, baseRow + 12, G.props(0))

  // Tide observatory / stone building mass (north-east exits)
  for (let row = 0; row < 5; row++) {
    for (let col = 24; col < 30; col++) {
      if (!isWalkCell(walkable, col, row)) {
        setTile(layers, "buildings", baseCol + col, baseRow + row, G.buildings(24 + ((col + row) % 3)))
      }
    }
  }

  // Warp pier: ensure walkable quay tiles at rivervale sail point
  const sailCol = baseCol + 10
  const sailRow = baseRow + 14
  setTile(layers, "ground", sailCol, sailRow, G.terrain(6))
  setTile(layers, "props", sailCol, sailRow, G.props(30))
}

function paintRivervaleHub(
  layers: Layers,
  scene: ExploreScene,
  chunkX: number,
  chunkY: number,
) {
  const baseCol = chunkX * SCENE_COLS
  const baseRow = chunkY * SCENE_ROWS
  stampSampleOntoRegion(layers, "public/world/maps/harbor-street-sample.tmj", baseCol + 5, baseRow + 3)
  const walkable = readWalkable(scene)

  for (let row = 0; row < SCENE_ROWS; row++) {
    for (let col = 0; col < SCENE_COLS; col++) {
      const rc = baseCol + col
      const rr = baseRow + row
      const walk = isWalkCell(walkable, col, row)
      const edgeRiver = col <= 2 || col >= SCENE_COLS - 3

      if (!walk) {
        if (edgeRiver && row >= 4 && row <= 15) {
          setTile(layers, "ground", rc, rr, G.terrain(1))
          setTile(layers, "water_and_edges", rc, rr, G.water(0))
          if (col <= 2) setTile(layers, "water_and_edges", rc, rr, G.water(7))
          if (col >= SCENE_COLS - 3) setTile(layers, "water_and_edges", rc, rr, G.water(6))
        } else if (row <= 3 || row >= 16) {
          setTile(layers, "ground", rc, rr, G.terrain(0))
          setTile(layers, "buildings", rc, rr, G.buildings(17 + ((col + row) % 2)))
        }
        continue
      }

      const pathCenter = col >= 14 && col <= 17
      setTile(
        layers,
        "ground",
        rc,
        rr,
        pathCenter ? G.terrain(24 + (row % 2)) : G.terrain((col + row) % 3 === 0 ? 32 : 0),
      )
      if (!pathCenter && (col + row) % 5 === 0) {
        setTile(layers, "decals", rc, rr, G.decals(9 + ((col + row) % 2)))
      }
    }
  }

  // Bridge cottages
  const cottageA = baseCol + 6
  const cottageB = baseCol + 22
  const cottageRow = baseRow + 5
  for (const [cx, wine] of [
    [cottageA, false],
    [cottageB, true],
  ] as const) {
    const ridge = wine ? G.buildings(8) : G.buildings(0)
    const mid = wine ? G.buildings(9) : G.buildings(1)
    setTile(layers, "buildings", cx, cottageRow, ridge)
    setTile(layers, "buildings", cx + 1, cottageRow, mid)
    setTile(layers, "buildings", cx + 2, cottageRow, ridge)
    setTile(layers, "buildings", cx, cottageRow + 1, G.buildings(16))
    setTile(layers, "buildings", cx + 1, cottageRow + 1, G.buildings(21))
    setTile(layers, "buildings", cx + 2, cottageRow + 1, G.buildings(18))
    setTile(layers, "buildings", cx, cottageRow + 2, G.buildings(23))
    setTile(layers, "buildings", cx + 1, cottageRow + 2, G.buildings(20))
    setTile(layers, "buildings", cx + 2, cottageRow + 2, G.buildings(23))
    setTile(layers, "decals", cx + 1, cottageRow + 1, G.decals(26))
  }

  // Stone bridge deck across the river (visual)
  for (let col = 3; col < SCENE_COLS - 3; col++) {
    if (col >= 13 && col <= 18) {
      setTile(layers, "ground", baseCol + col, baseRow + 10, G.terrain(3))
      setTile(layers, "decals", baseCol + col, baseRow + 10, G.decals(18))
    }
  }

  // Trees along the green
  setTile(layers, "props", baseCol + 11, baseRow + 8, G.props(18))
  setTile(layers, "props", baseCol + 12, baseRow + 8, G.props(19))
  setTile(layers, "props", baseCol + 11, baseRow + 9, G.props(26))
  setTile(layers, "props", baseCol + 12, baseRow + 9, G.props(27))
  setTile(layers, "props", baseCol + 19, baseRow + 10, G.props(16))
  setTile(layers, "props", baseCol + 20, baseRow + 10, G.props(17))
  setTile(layers, "props", baseCol + 19, baseRow + 11, G.props(24))
  setTile(layers, "props", baseCol + 20, baseRow + 11, G.props(25))

  // Harbor downriver warp footing
  const harborCol = baseCol + 16
  const harborRow = baseRow + 15
  setTile(layers, "ground", harborCol, harborRow, G.terrain(31))
  setTile(layers, "props", harborCol, harborRow, G.props(11))
}

function enforceWalkableClearance(
  layers: Layers,
  scene: ExploreScene,
  chunkX: number,
  chunkY: number,
) {
  const walkable = readWalkable(scene)
  const baseCol = chunkX * SCENE_COLS
  const baseRow = chunkY * SCENE_ROWS
  for (let row = 0; row < SCENE_ROWS; row++) {
    for (let col = 0; col < SCENE_COLS; col++) {
      if (!isWalkCell(walkable, col, row)) continue
      const rc = baseCol + col
      const rr = baseRow + row
      setTile(layers, "water_and_edges", rc, rr, 0)
      setTile(layers, "buildings", rc, rr, 0)
    }
  }
}

function scatterBackdropVariety(
  layers: Layers,
  regionId: "harbor_estuary" | "rivervale",
  chunkX: number,
  chunkY: number,
) {
  const baseCol = chunkX * SCENE_COLS
  const baseRow = chunkY * SCENE_ROWS
  for (let row = 0; row < SCENE_ROWS; row++) {
    for (let col = 0; col < SCENE_COLS; col++) {
      const rc = baseCol + col
      const rr = baseRow + row
      const h = (rc * 17 + rr * 31) % 97
      if (h % 11 !== 0) continue
      if (layers.buildings[idx(rc, rr)] || layers.water_and_edges[idx(rc, rr)]) continue
      if (regionId === "harbor_estuary") {
        setTile(layers, "ground", rc, rr, G.terrain(33 + (h % 3)))
        if (h % 23 === 0) setTile(layers, "decals", rc, rr, G.decals(11 + (h % 3)))
        if (h % 29 === 0) setTile(layers, "props", rc, rr, G.props(22 + (h % 4)))
      } else {
        setTile(layers, "ground", rc, rr, G.terrain([0, 1, 2, 24, 25, 32][h % 6] ?? 0))
        if (h % 13 === 0) setTile(layers, "decals", rc, rr, G.decals(8 + (h % 12)))
        if (h % 17 === 0) setTile(layers, "props", rc, rr, G.props((h % 20) + 4))
        if (h % 9 === 0) setTile(layers, "water_and_edges", rc, rr, G.water(h % 12))
      }
    }
  }
}

function fillRegionBackdrop(layers: Layers, regionId: "harbor_estuary" | "rivervale") {
  const sand = G.terrain(4)
  const grass = G.terrain(0)
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (layers.ground[idx(col, row)]) continue
      setTile(layers, "ground", col, row, regionId === "harbor_estuary" ? sand : grass)
    }
  }
}

function layerToTiled(layer: keyof Layers, id: number, data: number[]) {
  return {
    id,
    name: layer,
    type: "tilelayer",
    visible: true,
    opacity: 1,
    x: 0,
    y: 0,
    width: REGION_COLS,
    height: REGION_ROWS,
    data,
  }
}

export type GeneratedRegionMap = {
  regionId: string
  map: Record<string, unknown>
}

export function generateRegionMap(regionId: "harbor_estuary" | "rivervale"): GeneratedRegionMap {
  const regionJson = getRegionJson(regionId)
  const pack = serializeExploreScenesPack()
  const sceneMap = buildSceneMapFromPack(pack)
  const layers = emptyLayers()
  fillRegionBackdrop(layers, regionId)

  for (const chunk of regionJson.chunks) {
    const scene = sceneMap.get(chunk.locationId)
    if (!scene) continue
    if (regionId === "harbor_estuary") {
      paintHarborHub(layers, scene, chunk.chunkX, chunk.chunkY)
    } else {
      paintRivervaleHub(layers, scene, chunk.chunkX, chunk.chunkY)
    }
    scatterBackdropVariety(layers, regionId, chunk.chunkX, chunk.chunkY)
    enforceWalkableClearance(layers, scene, chunk.chunkX, chunk.chunkY)
  }

  const tilesets = loadEmbeddedTilesetsFromSample()
  const mapLayers = [
    layerToTiled("ground", 1, layers.ground),
    layerToTiled("water_and_edges", 2, layers.water_and_edges),
    layerToTiled("buildings", 3, layers.buildings),
    layerToTiled("shadows_and_decals", 4, layers.shadows_and_decals),
    layerToTiled("props", 5, layers.props),
    layerToTiled("decals", 6, layers.decals),
  ]

  return {
    regionId,
    map: {
      compressionlevel: -1,
      height: REGION_ROWS,
      width: REGION_COLS,
      infinite: false,
      orientation: "orthogonal",
      renderorder: "right-down",
      tiledversion: "1.11.0",
      tileheight: 64,
      tilewidth: 64,
      type: "map",
      version: "1.10",
      nextlayerid: 7,
      nextobjectid: 1,
      layers: mapLayers,
      tilesets,
    },
  }
}

export function buildAllRegionMaps(): GeneratedRegionMap[] {
  return [generateRegionMap("harbor_estuary"), generateRegionMap("rivervale")]
}

/** Tile ids that imply collision (water deep + building walls/roofs). */
export function classifyBlockedGids(tilesets: Array<{ firstgid: number; tiles?: Array<{ id: number; type?: string }> }>): Set<number> {
  const blocked = new Set<number>()
  for (const ts of tilesets) {
    const first = ts.firstgid ?? 1
    for (const tile of ts.tiles ?? []) {
      const type = tile.type ?? ""
      if (
        type.startsWith("water_") ||
        type.startsWith("roof_") ||
        type.startsWith("wall_") ||
        type.startsWith("door_") ||
        type.startsWith("window_") ||
        type === "garden_wall" ||
        type.startsWith("int_wall")
      ) {
        blocked.add(first + tile.id)
      }
    }
  }
  return blocked
}

export function validateGeneratedMap(
  regionJson: WorldRegionJson,
  map: { tilesets: unknown[]; layers: Array<{ name: string; data: number[] }> },
  collisionWalkable: boolean[][],
  minDistinct = 40,
): string[] {
  const errors: string[] = []
  const tilesets = map.tilesets as Array<{
    name: string
    firstgid: number
    tilecount: number
    source?: string
    tiles?: Array<{ id: number; type?: string }>
  }>
  for (const ts of tilesets) {
    if (ts.source) errors.push(`external_tileset:${ts.name}`)
  }
  const maxGid =
    Math.max(
      ...tilesets.map((ts) => (ts.firstgid ?? 1) + (ts.tilecount ?? 1) - 1),
      0,
    )
  const gidToSet = new Map<number, string>()
  for (const ts of tilesets) {
    const first = ts.firstgid ?? 1
    gidToSet.set(first, ts.name)
    for (let i = 1; i < (ts.tilecount ?? 1); i++) {
      gidToSet.set(first + i, ts.name)
    }
  }
  const blockedGids = classifyBlockedGids(tilesets)
  const usedGids = new Set<number>()

  for (const layer of map.layers) {
    for (const gid of layer.data) {
      if (!gid) continue
      usedGids.add(gid)
      if (gid > maxGid || !gidToSet.has(gid)) {
        errors.push(`orphan_gid:${layer.name}:${gid}`)
      }
      const col = 0
      void col
    }
  }
  if (usedGids.size < minDistinct) errors.push(`too_few_tiles:${usedGids.size}`)

  for (const layer of map.layers) {
    if (layer.name !== "water_and_edges" && layer.name !== "buildings") continue
    for (let row = 0; row < REGION_ROWS; row++) {
      for (let col = 0; col < REGION_COLS; col++) {
        const gid = layer.data[idx(col, row)] ?? 0
        if (!gid || !blockedGids.has(gid)) continue
        if (collisionWalkable[row]?.[col]) {
          errors.push(`blocked_on_walkable:${layer.name}:${col},${row}`)
        }
      }
    }
  }

  for (const spawn of Object.values(regionJson.spawns)) {
    if (!collisionWalkable[spawn.tileY]?.[spawn.tileX]) {
      errors.push(`spawn_blocked:${spawn.tileX},${spawn.tileY}`)
    }
  }
  for (const warp of regionJson.warps) {
    if (!collisionWalkable[warp.tileY]?.[warp.tileX]) {
      errors.push(`warp_blocked:${warp.id}`)
    }
  }

  return errors
}

export function collisionForRegion(regionId: "harbor_estuary" | "rivervale"): boolean[][] {
  const json = getRegionJson(regionId)
  const pack = serializeExploreScenesPack()
  const sceneMap = buildSceneMapFromPack(pack)
  return buildCollisionForRegion(json, sceneMap).walkable
}