import { readFileSync } from "node:fs"
import { join } from "node:path"
import { REGION_COLS, REGION_ROWS, SCENE_COLS, SCENE_ROWS } from "@/lib/world2d/constants"
import { normPointToSceneTile } from "@/lib/world2d/collision-grid"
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

const GRASS = G.terrain(0)
const GRASS_ALT = G.terrain(32)
const SAND = G.terrain(4)
const QUAY_H = G.terrain(6)

/** Props that read as repeating “wall” bands in screenshots (fence/crate rows). */
export const EDGE_WALL_PROP_GIDS = new Set([
  G.props(0),
  G.props(4),
  G.props(5),
  G.props(6),
  G.props(28),
])

/** Wall façade tiles that must not tile into long horizontal strips. */
const FACADE_WALL_GIDS = new Set([
  G.buildings(17),
  G.buildings(18),
  G.buildings(21),
  G.buildings(22),
  G.buildings(25),
  G.buildings(26),
  G.buildings(29),
])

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

function getTile(layers: Layers, layer: keyof Layers, col: number, row: number): number {
  if (col < 0 || row < 0 || col >= REGION_COLS || row >= REGION_ROWS) return 0
  return layers[layer][idx(col, row)] ?? 0
}

function decorHash(col: number, row: number): number {
  return (col * 17 + row * 31) % 100
}

function readWalkable(scene: ExploreScene): string[] {
  return scene.walkable ?? []
}

function isWalkCell(walkable: string[], col: number, row: number): boolean {
  return walkable[row]?.[col] === "."
}

function hubChunkBounds(): { c0: number; c1: number; r0: number; r1: number } {
  return { c0: SCENE_COLS, c1: SCENE_COLS * 2 - 1, r0: SCENE_ROWS, r1: SCENE_ROWS * 2 - 1 }
}

function inHubChunk(col: number, row: number): boolean {
  const h = hubChunkBounds()
  return col >= h.c0 && col <= h.c1 && row >= h.r0 && row <= h.r1
}

function isWaterCell(mask: boolean[][], col: number, row: number): boolean {
  return mask[row]?.[col] === true
}

export function loadEmbeddedTilesetsFromSample(): unknown[] {
  const samplePath = join(process.cwd(), "public/world/maps/harbor-street-sample.tmj")
  const sample = JSON.parse(readFileSync(samplePath, "utf8")) as { tilesets: unknown[] }
  return sample.tilesets.map((ts) => {
    const tileset = { ...(ts as Record<string, unknown>) }
    if (typeof tileset.image === "string") {
      tileset.image = tileset.image.replace(/^\.\.\/tilesets\//, "/world/tilesets/")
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
    roof_and_light_overlays: "shadows_and_decals",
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

function fillBaseGround(layers: Layers, regionId: "harbor_estuary" | "rivervale") {
  const base = regionId === "harbor_estuary" ? SAND : GRASS
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      setTile(layers, "ground", col, row, base)
      if (inHubChunk(col, row)) continue
      if (decorHash(col, row) < 10) {
        setTile(layers, "decals", col, row, G.decals(9 + (decorHash(col, row) % 2)))
      }
    }
  }
}

function waterShoreGid(landN: boolean, landS: boolean, landE: boolean, landW: boolean): number {
  if (landN && landW && !landS && !landE) return G.water(8)
  if (landN && landE && !landS && !landW) return G.water(9)
  if (landS && landW && !landN && !landE) return G.water(10)
  if (landS && landE && !landN && !landW) return G.water(11)
  if (landN && !landS && !landE && !landW) return G.water(4)
  if (landS && !landN && !landE && !landW) return G.water(5)
  if (landE && !landW && !landN && !landS) return G.water(6)
  if (landW && !landE && !landN && !landS) return G.water(7)
  if ([landN, landS, landE, landW].filter(Boolean).length >= 2) return G.water(3)
  return G.water(0)
}

function paintWaterMask(layers: Layers, mask: boolean[][]) {
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (!isWaterCell(mask, col, row)) continue
      setTile(layers, "ground", col, row, SAND)
      const landN = !isWaterCell(mask, col, row - 1)
      const landS = !isWaterCell(mask, col, row + 1)
      const landE = !isWaterCell(mask, col + 1, row)
      const landW = !isWaterCell(mask, col - 1, row)
      const shore =
        landN || landS || landE || landW
          ? waterShoreGid(landN, landS, landE, landW)
          : G.water(0)
      setTile(layers, "water_and_edges", col, row, shore)
    }
  }
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (isWaterCell(mask, col, row)) continue
      const touchesWater =
        isWaterCell(mask, col - 1, row) ||
        isWaterCell(mask, col + 1, row) ||
        isWaterCell(mask, col, row - 1) ||
        isWaterCell(mask, col, row + 1)
      if (!touchesWater) continue
      const existing = getTile(layers, "ground", col, row)
      if (existing === GRASS || existing === GRASS_ALT || existing === 0) {
        setTile(layers, "ground", col, row, SAND)
      }
    }
  }
  const dist = Array.from({ length: REGION_ROWS }, () => Array.from({ length: REGION_COLS }, () => -1))
  const q: Array<{ col: number; row: number }> = []
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (!isWaterCell(mask, col, row)) continue
      for (const [dc, dr] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ] as const) {
        const nc = col + dc
        const nr = row + dr
        if (nc < 0 || nr < 0 || nc >= REGION_COLS || nr >= REGION_ROWS) continue
        if (isWaterCell(mask, nc, nr)) continue
        if (dist[nr]![nc] !== -1) continue
        dist[nr]![nc] = 1
        q.push({ col: nc, row: nr })
      }
    }
  }
  let head = 0
  while (head < q.length) {
    const { col, row } = q[head++]!
    const d = dist[row]![col] ?? 99
    if (d >= 2) continue
    for (const [dc, dr] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ] as const) {
      const nc = col + dc
      const nr = row + dr
      if (nc < 0 || nr < 0 || nc >= REGION_COLS || nr >= REGION_ROWS) continue
      if (isWaterCell(mask, nc, nr) || dist[nr]![nc] !== -1) continue
      dist[nr]![nc] = d + 1
      q.push({ col: nc, row: nr })
    }
  }
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      const d = dist[row]![col] ?? -1
      if (d < 1 || d > 2) continue
      const existing = getTile(layers, "ground", col, row)
      if (existing === GRASS || existing === GRASS_ALT || existing === 0) {
        setTile(layers, "ground", col, row, SAND)
      }
    }
  }
}

function estuaryBackdropMask(): boolean[][] {
  const h = hubChunkBounds()
  const mask = Array.from({ length: REGION_ROWS }, () => Array.from({ length: REGION_COLS }, () => false))
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (inHubChunk(col, row)) continue
      if (row >= h.r1 + 4) {
        mask[row]![col] = true
        continue
      }
      if (col >= REGION_COLS - 14 && row >= h.r0 + 8) mask[row]![col] = true
    }
  }
  return mask
}

function rivervaleBackdropMask(): boolean[][] {
  return Array.from({ length: REGION_ROWS }, () => Array.from({ length: REGION_COLS }, () => false))
}

function sceneRiverMask(
  walkable: string[],
  baseCol: number,
  baseRow: number,
  mask: boolean[][],
) {
  for (let row = 0; row < SCENE_ROWS; row++) {
    for (let col = 0; col < SCENE_COLS; col++) {
      if (isWalkCell(walkable, col, row)) continue
      const riverBand = (col <= 2 || col >= SCENE_COLS - 3) && row >= 4 && row <= 15
      if (riverBand) mask[baseRow + row]![baseCol + col] = true
    }
  }
}

function sceneHarborWaterMask(
  walkable: string[],
  baseCol: number,
  baseRow: number,
  mask: boolean[][],
) {
  for (let row = 0; row < SCENE_ROWS; row++) {
    for (let col = 0; col < SCENE_COLS; col++) {
      if (isWalkCell(walkable, col, row)) continue
      const estuary = row >= 12 || (col >= 24 && row >= 8)
      if (estuary) mask[baseRow + row]![baseCol + col] = true
    }
  }
}

function pathTerrainGid(n: boolean, s: boolean, e: boolean, w: boolean): number {
  if (n && s && e && w) return G.terrain(30)
  if (n && e && !s && !w) return G.terrain(26)
  if (n && w && !s && !e) return G.terrain(27)
  if (s && e && !n && !w) return G.terrain(28)
  if (s && w && !n && !e) return G.terrain(29)
  if (n && s && !e && !w) return G.terrain(25)
  if (e && w && !n && !s) return G.terrain(24)
  if (n || s) return G.terrain(25)
  if (e || w) return G.terrain(24)
  return G.terrain(24)
}

export function computeMainPathMask(
  walkable: boolean[][],
  start: { tileX: number; tileY: number },
  targets: Array<{ tileX: number; tileY: number }>,
): boolean[][] {
  const mask = Array.from({ length: REGION_ROWS }, () => Array.from({ length: REGION_COLS }, () => false))
  const key = (c: number, r: number) => `${c},${r}`
  const parent = new Map<string, string>()
  const q: Array<{ tileX: number; tileY: number }> = []
  parent.set(key(start.tileX, start.tileY), "")
  q.push(start)
  const dirs = [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ] as const

  let head = 0
  while (head < q.length) {
    const { tileX, tileY } = q[head++]!
    for (const [dc, dr] of dirs) {
      const nc = tileX + dc
      const nr = tileY + dr
      if (!walkable[nr]?.[nc]) continue
      const k = key(nc, nr)
      if (parent.has(k)) continue
      parent.set(k, key(tileX, tileY))
      q.push({ tileX: nc, tileY: nr })
    }
  }

  for (const t of targets) {
    let cur = key(t.tileX, t.tileY)
    if (!parent.has(cur)) continue
    while (cur) {
      const [c, r] = cur.split(",").map(Number) as [number, number]
      mask[r]![c] = true
      const p = parent.get(cur)
      if (!p) break
      cur = p
    }
  }
  return mask
}

function paintOpenWalkable(
  layers: Layers,
  walkable: string[],
  baseCol: number,
  baseRow: number,
  pathMask: boolean[][],
  waterMask: boolean[][],
) {
  for (let row = 0; row < SCENE_ROWS; row++) {
    for (let col = 0; col < SCENE_COLS; col++) {
      if (!isWalkCell(walkable, col, row)) continue
      const rc = baseCol + col
      const rr = baseRow + row
      if (isWaterCell(waterMask, rc, rr)) continue
      const nearWater =
        isWaterCell(waterMask, rc - 1, rr) ||
        isWaterCell(waterMask, rc + 1, rr) ||
        isWaterCell(waterMask, rc, rr - 1) ||
        isWaterCell(waterMask, rc, rr + 1)
      if (!getTile(layers, "ground", rc, rr) && nearWater) {
        setTile(layers, "ground", rc, rr, row >= 11 ? QUAY_H : SAND)
        continue
      }
      if (getTile(layers, "ground", rc, rr)) continue
      if (pathMask[rr]?.[rc]) {
        const n = pathMask[rr - 1]?.[rc] === true
        const s = pathMask[rr + 1]?.[rc] === true
        const e = pathMask[rr]?.[rc + 1] === true
        const w = pathMask[rr]?.[rc - 1] === true
        setTile(layers, "ground", rc, rr, pathTerrainGid(n, s, e, w))
      } else if (row >= 11) {
        setTile(layers, "ground", rc, rr, QUAY_H)
      } else {
        setTile(layers, "ground", rc, rr, GRASS)
      }
    }
  }
}

function extendHarborQuay(
  layers: Layers,
  walkable: string[],
  baseCol: number,
  baseRow: number,
  waterMask: boolean[][],
) {
  for (let col = 0; col < SCENE_COLS; col++) {
    for (let row = 14; row < SCENE_ROWS; row++) {
      if (!isWalkCell(walkable, col, row) || col < 4 || col > 26) continue
      const rc = baseCol + col
      const rr = baseRow + row
      if (!getTile(layers, "ground", rc, rr)) setTile(layers, "ground", rc, rr, QUAY_H)
    }
  }
  for (let row = 0; row < SCENE_ROWS; row++) {
    for (let col = 0; col < SCENE_COLS; col++) {
      const rc = baseCol + col
      const rr = baseRow + row
      if (isWalkCell(walkable, col, row)) continue
      if (!isWaterCell(waterMask, rc, rr)) continue
      if (getTile(layers, "buildings", rc, rr) || getTile(layers, "props", rc, rr)) continue
    }
  }
}

function placeDoorLanterns(layers: Layers, scene: ExploreScene, chunkX: number, chunkY: number) {
  const baseCol = chunkX * SCENE_COLS
  const baseRow = chunkY * SCENE_ROWS
  for (const hs of scene.hotspots) {
    if (!hs.id.startsWith("hs-exit-")) continue
    const { col, row } = normPointToSceneTile(hs.standAt.x, hs.standAt.y)
    const rc = baseCol + col
    const rr = baseRow + row
    if (getTile(layers, "props", rc, rr)) continue
    setTile(layers, "decals", rc, rr, G.decals(26))
  }
}

function clearWalkableObstacles(layers: Layers, scene: ExploreScene, chunkX: number, chunkY: number) {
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
  const collision = buildCollisionForRegion(regionJson, sceneMap).walkable
  const pathMask = computeMainPathMask(
    collision,
    regionJson.spawns.default,
    regionJson.warps.map((w) => ({ tileX: w.tileX, tileY: w.tileY })),
  )

  const layers = emptyLayers()
  fillBaseGround(layers, regionId)

  const waterMask =
    regionId === "harbor_estuary" ? estuaryBackdropMask() : rivervaleBackdropMask()

  for (const chunk of regionJson.chunks) {
    const scene = sceneMap.get(chunk.locationId)
    if (!scene) continue
    const baseCol = chunk.chunkX * SCENE_COLS
    const baseRow = chunk.chunkY * SCENE_ROWS
    const walkable = readWalkable(scene)

    if (regionId === "harbor_estuary") {
      sceneHarborWaterMask(walkable, baseCol, baseRow, waterMask)
    } else {
      sceneRiverMask(walkable, baseCol, baseRow, waterMask)
    }

    const sampleCol = regionId === "harbor_estuary" ? baseCol + 4 : baseCol + 6
    const sampleRow = regionId === "harbor_estuary" ? baseRow + 2 : baseRow + 3
    stampSampleOntoRegion(layers, "public/world/maps/harbor-street-sample.tmj", sampleCol, sampleRow)

    paintOpenWalkable(layers, walkable, baseCol, baseRow, pathMask, waterMask)
    if (regionId === "harbor_estuary") {
      extendHarborQuay(layers, walkable, baseCol, baseRow, waterMask)
    }
    placeDoorLanterns(layers, scene, chunk.chunkX, chunk.chunkY)
    clearWalkableObstacles(layers, scene, chunk.chunkX, chunk.chunkY)
  }

  paintWaterMask(layers, waterMask)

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

export function classifyBlockedGids(
  tilesets: Array<{ firstgid: number; tiles?: Array<{ id: number; type?: string }> }>,
): Set<number> {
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

function isCheckerProneFillGid(gid: number): boolean {
  if (gid < G.terrain(0) || gid > G.terrain(39)) return false
  const tid = gid - G.terrain(0)
  if (tid >= 8 && tid <= 30) return false
  return tid === 0 || tid === 1 || tid === 2 || tid === 3 || tid === 4 || tid === 32
}

function nearWaterTile(
  waterData: number[],
  col: number,
  row: number,
  radius = 1,
): boolean {
  for (let dr = -radius; dr <= radius; dr++) {
    for (let dc = -radius; dc <= radius; dc++) {
      const r = row + dr
      const c = col + dc
      if (r < 0 || c < 0 || r >= REGION_ROWS || c >= REGION_COLS) continue
      if ((waterData[idx(c, r)] ?? 0) > 0) return true
    }
  }
  return false
}

export function detectGroundCheckerboard(
  map: { layers: Array<{ name: string; data: number[] }> },
): string[] {
  const ground = map.layers.find((l) => l.name === "ground")
  const water = map.layers.find((l) => l.name === "water_and_edges")
  if (!ground) return []
  const errors: string[] = []
  const data = ground.data
  const waterData = water?.data ?? []
  for (let row = 0; row < REGION_ROWS - 1; row++) {
    for (let col = 0; col < REGION_COLS - 1; col++) {
      const a = data[idx(col, row)] ?? 0
      const b = data[idx(col + 1, row)] ?? 0
      const c = data[idx(col, row + 1)] ?? 0
      const d = data[idx(col + 1, row + 1)] ?? 0
      if (!isCheckerProneFillGid(a) || !isCheckerProneFillGid(b)) continue
      if (!isCheckerProneFillGid(c) || !isCheckerProneFillGid(d)) continue
      if (a === c && b === d && a !== b) {
        const shoreBlend =
          nearWaterTile(waterData, col, row) ||
          nearWaterTile(waterData, col + 1, row) ||
          nearWaterTile(waterData, col, row + 1) ||
          nearWaterTile(waterData, col + 1, row + 1)
        if (shoreBlend) continue
        const ababa =
          (data[idx(col + 2, row)] ?? 0) === a && (data[idx(col + 2, row + 1)] ?? 0) === b
        if (!ababa) continue
        errors.push(`ground_checker_2x2:${col},${row}:${a}/${b}`)
      }
    }
  }
  return errors
}

export function detectRepeatedFacadeWalls(
  map: { layers: Array<{ name: string; data: number[] }> },
): string[] {
  const buildings = map.layers.find((l) => l.name === "buildings")
  if (!buildings) return []
  const errors: string[] = []
  const data = buildings.data
  for (let row = 0; row < REGION_ROWS; row++) {
    let runGid = 0
    let runLen = 0
    for (let col = 0; col < REGION_COLS; col++) {
      const gid = data[idx(col, row)] ?? 0
      const facade = FACADE_WALL_GIDS.has(gid)
      if (facade && gid === runGid) {
        runLen++
      } else {
        if (runLen >= 6) errors.push(`facade_wall_run:${row}:${col - runLen}:len${runLen}`)
        runGid = facade ? gid : 0
        runLen = facade ? 1 : 0
      }
    }
    if (runLen >= 6) errors.push(`facade_wall_run:${row}:${REGION_COLS - runLen}:len${runLen}`)
  }
  return errors
}

export function detectEdgeWallRows(
  map: { layers: Array<{ name: string; data: number[] }> },
): string[] {
  const props = map.layers.find((l) => l.name === "props")
  if (!props) return []
  const errors: string[] = []
  const h = hubChunkBounds()
  const scanRows = new Set<number>([
    0,
    1,
    2,
    REGION_ROWS - 3,
    REGION_ROWS - 2,
    REGION_ROWS - 1,
    h.r0,
    h.r0 + 1,
    h.r0 + 2,
    h.r0 + 3,
    h.r1 - 2,
    h.r1 - 1,
    h.r1,
  ])

  for (const row of scanRows) {
    let run = 0
    let wallCount = 0
    for (let col = 0; col < REGION_COLS; col++) {
      const gid = props.data[idx(col, row)] ?? 0
      const isWall = EDGE_WALL_PROP_GIDS.has(gid)
      if (isWall) {
        run++
        wallCount++
      } else {
        if (run >= 8) errors.push(`edge_wall_row:${row}:${col - run}`)
        run = 0
      }
    }
    if (run >= 8) errors.push(`edge_wall_row:${row}:${REGION_COLS - run}`)
    if (wallCount >= 12 && wallCount / REGION_COLS > 0.35) {
      errors.push(`edge_wall_density:${row}:${wallCount}`)
    }
  }
  return errors
}

export function validatePathConnectivity(
  walkable: boolean[][],
  regionJson: WorldRegionJson,
): string[] {
  const errors: string[] = []
  const mask = computeMainPathMask(
    walkable,
    regionJson.spawns.default,
    regionJson.warps.map((w) => ({ tileX: w.tileX, tileY: w.tileY })),
  )
  for (const warp of regionJson.warps) {
    if (!mask[warp.tileY]?.[warp.tileX]) errors.push(`path_unreachable:${warp.id}`)
  }
  if (!mask[regionJson.spawns.default.tileY]?.[regionJson.spawns.default.tileX]) {
    errors.push("path_unreachable:default_spawn")
  }
  return errors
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
  const maxGid = Math.max(...tilesets.map((ts) => (ts.firstgid ?? 1) + (ts.tilecount ?? 1) - 1), 0)
  const gidToSet = new Map<number, string>()
  for (const ts of tilesets) {
    const first = ts.firstgid ?? 1
    gidToSet.set(first, ts.name)
    for (let i = 1; i < (ts.tilecount ?? 1); i++) gidToSet.set(first + i, ts.name)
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

  errors.push(...detectEdgeWallRows(map))
  errors.push(...detectGroundCheckerboard(map))
  errors.push(...detectRepeatedFacadeWalls(map))
  errors.push(...validatePathConnectivity(collisionWalkable, regionJson))

  return errors
}

export function collisionForRegion(regionId: "harbor_estuary" | "rivervale"): boolean[][] {
  const json = getRegionJson(regionId)
  const pack = serializeExploreScenesPack()
  const sceneMap = buildSceneMapFromPack(pack)
  return buildCollisionForRegion(json, sceneMap).walkable
}