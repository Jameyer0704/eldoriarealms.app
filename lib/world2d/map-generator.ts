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

/** Props that read as repeating “wall” bands in screenshots (fence/crate rows). */
export const EDGE_WALL_PROP_GIDS = new Set([
  G.props(0),
  G.props(4),
  G.props(5),
  G.props(6),
  G.props(28),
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

function paintEstuaryBackdrop(layers: Layers) {
  const h = hubChunkBounds()
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (inHubChunk(col, row)) continue
      const sea = row >= h.r1 - 4 || col >= h.c1 + 6
      const marsh = col < h.c0 - 6 && row > h.r0
      if (sea) {
        setTile(layers, "ground", col, row, G.terrain(4))
        setTile(layers, "water_and_edges", col, row, G.water(0))
        const shoreN = row > 0 && getTile(layers, "water_and_edges", col, row - 1) === 0
        const shoreW = col > 0 && getTile(layers, "water_and_edges", col - 1, row) === 0
        if (shoreN) setTile(layers, "water_and_edges", col, row, G.water(4))
        if (shoreW) setTile(layers, "water_and_edges", col, row, G.water(7))
        if (shoreN && shoreW) setTile(layers, "water_and_edges", col, row, G.water(8))
      } else if (marsh) {
        setTile(layers, "ground", col, row, G.terrain(5))
        if ((col + row) % 5 === 0) setTile(layers, "decals", col, row, G.decals(11))
      } else if (row < h.r0) {
        setTile(layers, "ground", col, row, G.terrain((col + row) % 3))
        if ((col + row) % 7 === 0) {
          setTile(layers, "props", col, row, G.props(18))
          setTile(layers, "props", col + 1, row, G.props(19))
        }
      } else {
        setTile(layers, "ground", col, row, G.terrain(4 + ((col + row) % 3)))
        if ((col + row) % 9 === 0) setTile(layers, "decals", col, row, G.decals(14))
      }
    }
  }
}

function paintRivervaleBackdrop(layers: Layers) {
  const h = hubChunkBounds()
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (inHubChunk(col, row)) continue
      const westRiver = col < h.c0 + 2
      const eastRiver = col > h.c1 - 2
      if (westRiver || eastRiver) {
        setTile(layers, "ground", col, row, G.terrain(1))
        setTile(layers, "water_and_edges", col, row, G.water(0))
        if (westRiver) setTile(layers, "water_and_edges", col, row, G.water(7))
        if (eastRiver) setTile(layers, "water_and_edges", col, row, G.water(6))
      } else if (row < h.r0) {
        setTile(layers, "ground", col, row, G.terrain((col + row) % 3))
        if ((col + row) % 6 === 0) {
          setTile(layers, "props", col, row, G.props(16))
          setTile(layers, "props", col + 1, row, G.props(17))
          setTile(layers, "props", col, row + 1, G.props(24))
          setTile(layers, "props", col + 1, row + 1, G.props(25))
        }
      } else if (row > h.r1) {
        setTile(layers, "ground", col, row, G.terrain(32 + ((col + row) % 2)))
        if ((col * 3 + row) % 11 === 0) setTile(layers, "decals", col, row, G.decals(8 + (col % 4)))
      } else {
        setTile(layers, "ground", col, row, G.terrain((col + row) % 4))
      }
    }
  }
}

function paintTreeCluster(layers: Layers, col: number, row: number) {
  setTile(layers, "props", col, row, G.props(18))
  setTile(layers, "props", col + 1, row, G.props(19))
  setTile(layers, "props", col, row + 1, G.props(26))
  setTile(layers, "props", col + 1, row + 1, G.props(27))
  setTile(layers, "decals", col, row + 1, G.decals(25))
}

function paintStoneCliff(layers: Layers, col: number, row: number) {
  setTile(layers, "buildings", col, row, G.buildings(24 + ((col + row) % 3)))
  setTile(layers, "ground", col, row, G.terrain(2))
}

function paintBlockedCell(
  layers: Layers,
  regionId: "harbor_estuary" | "rivervale",
  col: number,
  row: number,
  sceneCol: number,
  sceneRow: number,
) {
  if (regionId === "harbor_estuary") {
    const pier = sceneRow >= 11 || (sceneCol >= 22 && sceneRow >= 7)
    if (pier) {
      setTile(layers, "ground", col, row, G.terrain(6 + (sceneCol % 2)))
      setTile(layers, "water_and_edges", col, row, G.water(12 + (sceneCol % 4)))
      return
    }
    if (sceneRow <= 3) {
      paintStoneCliff(layers, col, row)
      if (sceneCol % 5 === 0) paintTreeCluster(layers, col, sceneRow === 1 ? row : row - 1)
      return
    }
    paintStoneCliff(layers, col, row)
    return
  }

  const riverBand = sceneCol <= 2 || sceneCol >= SCENE_COLS - 3
  if (riverBand && sceneRow >= 4 && sceneRow <= 15) {
    setTile(layers, "ground", col, row, G.terrain(1))
    setTile(layers, "water_and_edges", col, row, G.water(0))
    setTile(layers, "water_and_edges", col, row, G.water(sceneCol <= 2 ? 7 : 6))
    return
  }
  if (sceneRow <= 3) {
    if (sceneCol % 4 === 0) paintTreeCluster(layers, col, row)
    else setTile(layers, "ground", col, row, G.terrain(0))
    return
  }
  if (sceneRow >= 16) {
    setTile(layers, "ground", col, row, G.terrain(2))
    setTile(layers, "buildings", col, row, G.buildings(7))
    return
  }
  paintStoneCliff(layers, col, row)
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

function grassBlendGid(n: boolean, s: boolean, e: boolean, w: boolean): number {
  if (n && e) return G.terrain(13)
  if (n && w) return G.terrain(12)
  if (s && e) return G.terrain(15)
  if (s && w) return G.terrain(14)
  if (n) return G.terrain(8)
  if (s) return G.terrain(9)
  if (e) return G.terrain(10)
  if (w) return G.terrain(11)
  return G.terrain(0)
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
  const sk = key(start.tileX, start.tileY)
  parent.set(sk, "")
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
      if (mask[r]) mask[r]![c] = true
      const p = parent.get(cur)
      if (!p) break
      cur = p
    }
  }
  return mask
}

function paintWalkableGround(
  layers: Layers,
  walkable: string[],
  baseCol: number,
  baseRow: number,
  pathMask: boolean[][],
  quay = false,
) {
  for (let row = 0; row < SCENE_ROWS; row++) {
    for (let col = 0; col < SCENE_COLS; col++) {
      if (!isWalkCell(walkable, col, row)) continue
      const rc = baseCol + col
      const rr = baseRow + row
      if (pathMask[rr]?.[rc]) {
        const n = pathMask[rr - 1]?.[rc] === true
        const s = pathMask[rr + 1]?.[rc] === true
        const e = pathMask[rr]?.[rc + 1] === true
        const w = pathMask[rr]?.[rc - 1] === true
        setTile(layers, "ground", rc, rr, pathTerrainGid(n, s, e, w))
        if (quay && row >= 11) setTile(layers, "ground", rc, rr, G.terrain(6 + (col % 2)))
        continue
      }
      const touchesPath =
        pathMask[rr - 1]?.[rc] ||
        pathMask[rr + 1]?.[rc] ||
        pathMask[rr]?.[rc - 1] ||
        pathMask[rr]?.[rc + 1]
      if (touchesPath) {
        const n = pathMask[rr - 1]?.[rc] === true
        const s = pathMask[rr + 1]?.[rc] === true
        const e = pathMask[rr]?.[rc + 1] === true
        const w = pathMask[rr]?.[rc - 1] === true
        setTile(layers, "ground", rc, rr, grassBlendGid(n, s, e, w))
      } else {
        setTile(layers, "ground", rc, rr, G.terrain((col + row) % 3 === 0 ? 32 : 0))
        if ((col + row) % 6 === 0) setTile(layers, "decals", rc, rr, G.decals(9 + ((col + row) % 3)))
      }
    }
  }
}

function stampCottage(
  layers: Layers,
  col: number,
  row: number,
  wine: boolean,
) {
  const ridge = wine ? G.buildings(8) : G.buildings(0)
  const mid = wine ? G.buildings(9) : G.buildings(1)
  setTile(layers, "buildings", col, row, ridge)
  setTile(layers, "buildings", col + 1, row, mid)
  setTile(layers, "buildings", col + 2, row, ridge)
  setTile(layers, "buildings", col, row + 1, G.buildings(16))
  setTile(layers, "buildings", col + 1, row + 1, G.buildings(21))
  setTile(layers, "buildings", col + 2, row + 1, G.buildings(18))
  setTile(layers, "buildings", col, row + 2, G.buildings(23))
  setTile(layers, "buildings", col + 1, row + 2, G.buildings(20))
  setTile(layers, "buildings", col + 2, row + 2, G.buildings(23))
  setTile(layers, "decals", col + 1, row + 1, G.decals(26))
  setTile(layers, "props", col + 1, row + 3, G.props(2))
  setTile(layers, "props", col + 1, row + 4, G.props(3))
}

function stampTavern(layers: Layers, col: number, row: number) {
  const tiles: Array<[number, number, number]> = [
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
  for (const [dc, dr, gid] of tiles) {
    setTile(layers, "buildings", col + dc, row + dr, gid)
  }
  setTile(layers, "decals", col + 1, row, G.decals(1))
  setTile(layers, "decals", col + 1, row + 1, G.decals(26))
  setTile(layers, "props", col + 1, row + 4, G.props(2))
  setTile(layers, "props", col + 1, row + 5, G.props(3))
}

function placeHotspotMarkers(
  layers: Layers,
  scene: ExploreScene,
  chunkX: number,
  chunkY: number,
) {
  const baseCol = chunkX * SCENE_COLS
  const baseRow = chunkY * SCENE_ROWS
  for (const hs of scene.hotspots) {
    const { col, row } = normPointToSceneTile(hs.standAt.x, hs.standAt.y)
    const rc = baseCol + col
    const rr = baseRow + row
    if (hs.id.startsWith("hs-exit-")) {
      setTile(layers, "props", rc, rr - 1, G.props(2))
      setTile(layers, "props", rc, rr, G.props(3))
      setTile(layers, "decals", rc, rr, G.decals(26))
    } else if (hs.id === "hs-crates" || hs.id === "hs-cellar-crates") {
      setTile(layers, "props", rc - 1, rr, G.props(28))
      setTile(layers, "props", rc, rr, G.props(0))
    } else if (hs.id === "hs-rope-seller" || hs.id.includes("stall")) {
      setTile(layers, "props", rc, rr - 1, G.props(14))
      setTile(layers, "props", rc + 1, rr - 1, G.props(15))
      setTile(layers, "props", rc, rr, G.props(20))
      setTile(layers, "props", rc + 1, rr, G.props(21))
    } else if (hs.id === "hs-ferry-gangplank" || hs.id === "hs-midspan-rail") {
      setTile(layers, "props", rc, rr, G.props(30))
      setTile(layers, "decals", rc, rr, G.decals(19))
    } else if (hs.id === "hs-tide-register" || hs.id === "hs-toll-slate") {
      setTile(layers, "props", rc, rr, G.props(23))
    } else if (hs.type === "npc") {
      setTile(layers, "decals", rc, rr, G.decals(7))
    }
  }
}

function paintHarborHub(
  layers: Layers,
  scene: ExploreScene,
  chunkX: number,
  chunkY: number,
  pathMask: boolean[][],
) {
  const baseCol = chunkX * SCENE_COLS
  const baseRow = chunkY * SCENE_ROWS
  stampSampleOntoRegion(layers, "public/world/maps/harbor-street-sample.tmj", baseCol + 4, baseRow + 2)
  const walkable = readWalkable(scene)

  for (let row = 0; row < SCENE_ROWS; row++) {
    for (let col = 0; col < SCENE_COLS; col++) {
      if (isWalkCell(walkable, col, row)) continue
      paintBlockedCell(layers, "harbor_estuary", baseCol + col, baseRow + row, col, row)
    }
  }

  paintWalkableGround(layers, walkable, baseCol, baseRow, pathMask, true)

  stampTavern(layers, baseCol + 9, baseRow + 4)

  for (let row = 0; row < 5; row++) {
    for (let col = 24; col < 30; col++) {
      if (!isWalkCell(walkable, col, row)) {
        setTile(layers, "buildings", baseCol + col, baseRow + row, G.buildings(24 + ((col + row) % 3)))
      }
    }
  }

  const sailCol = baseCol + 10
  const sailRow = baseRow + 14
  setTile(layers, "ground", sailCol, sailRow, G.terrain(31))
  setTile(layers, "props", sailCol, sailRow, G.props(11))
}

function paintRivervaleHub(
  layers: Layers,
  scene: ExploreScene,
  chunkX: number,
  chunkY: number,
  pathMask: boolean[][],
) {
  const baseCol = chunkX * SCENE_COLS
  const baseRow = chunkY * SCENE_ROWS
  stampSampleOntoRegion(layers, "public/world/maps/harbor-street-sample.tmj", baseCol + 5, baseRow + 3)
  const walkable = readWalkable(scene)

  for (let row = 0; row < SCENE_ROWS; row++) {
    for (let col = 0; col < SCENE_COLS; col++) {
      if (isWalkCell(walkable, col, row)) continue
      paintBlockedCell(layers, "rivervale", baseCol + col, baseRow + row, col, row)
    }
  }

  paintWalkableGround(layers, walkable, baseCol, baseRow, pathMask, false)

  stampCottage(layers, baseCol + 6, baseRow + 5, false)
  stampCottage(layers, baseCol + 22, baseRow + 5, true)

  for (let col = 3; col < SCENE_COLS - 3; col++) {
    if (col >= 13 && col <= 18) {
      setTile(layers, "ground", baseCol + col, baseRow + 10, G.terrain(3))
      setTile(layers, "decals", baseCol + col, baseRow + 10, G.decals(18))
    }
  }

  paintTreeCluster(layers, baseCol + 11, baseRow + 8)
  paintTreeCluster(layers, baseCol + 19, baseRow + 10)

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

function stripFenceWallRows(layers: Layers) {
  const h = hubChunkBounds()
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      const gid = getTile(layers, "props", col, row)
      if (!EDGE_WALL_PROP_GIDS.has(gid)) continue
      const edgeBand = row <= 2 || row >= REGION_ROWS - 3 || col <= 2 || col >= REGION_COLS - 3
      const hubNorth = row >= h.r0 && row <= h.r0 + 3 && col >= h.c0 && col <= h.c1
      const hubSouth = row >= h.r1 - 2 && row <= h.r1 && col >= h.c0 && col <= h.c1
      if (edgeBand || hubNorth || hubSouth) {
        setTile(layers, "props", col, row, 0)
      }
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
  const warpTargets = regionJson.warps.map((w) => ({ tileX: w.tileX, tileY: w.tileY }))
  const pathMask = computeMainPathMask(collision, regionJson.spawns.default, warpTargets)

  const layers = emptyLayers()
  if (regionId === "harbor_estuary") paintEstuaryBackdrop(layers)
  else paintRivervaleBackdrop(layers)

  for (const chunk of regionJson.chunks) {
    const scene = sceneMap.get(chunk.locationId)
    if (!scene) continue
    if (regionId === "harbor_estuary") {
      paintHarborHub(layers, scene, chunk.chunkX, chunk.chunkY, pathMask)
    } else {
      paintRivervaleHub(layers, scene, chunk.chunkX, chunk.chunkY, pathMask)
    }
    placeHotspotMarkers(layers, scene, chunk.chunkX, chunk.chunkY)
    enforceWalkableClearance(layers, scene, chunk.chunkX, chunk.chunkY)
  }

  stripFenceWallRows(layers)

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
    if (!mask[warp.tileY]?.[warp.tileX]) {
      errors.push(`path_unreachable:${warp.id}`)
    }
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
  errors.push(...validatePathConnectivity(collisionWalkable, regionJson))

  return errors
}

export function collisionForRegion(regionId: "harbor_estuary" | "rivervale"): boolean[][] {
  const json = getRegionJson(regionId)
  const pack = serializeExploreScenesPack()
  const sceneMap = buildSceneMapFromPack(pack)
  return buildCollisionForRegion(json, sceneMap).walkable
}