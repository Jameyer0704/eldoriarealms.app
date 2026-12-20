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

/**
 * Tiles v1.4 keeps props 0–31 on the base sheet (gids 101–132).
 * Extra Rivervale props live on props-rivervale-append. Interiors start at 133.
 */
const G = {
  terrain: (id: number) => id + 1,
  water: (id: number) => 41 + id,
  buildings: (id: number) => 61 + id,
  props: (id: number) => 101 + id,
  interiors: (id: number) => 133 + id,
  decals: (id: number) => 145 + id,
  terrainRv: (id: number) => 177 + id,
  buildingsRv1: (id: number) => 185 + id,
  buildingsRv2: (id: number) => 217 + id,
  propsRv: (id: number) => 249 + id,
} as const

export const MAP_TILE_LAYERS = ["ground", "decor", "collision", "above"] as const
export const INTERIOR_COLS = 32
export const INTERIOR_ROWS = 18
const COLLISION_GID = 1
const TILE_PX = 64

const TILESET_PACK: Array<{ file: string; firstgid: number }> = [
  { file: "terrain", firstgid: 1 },
  { file: "water", firstgid: 41 },
  { file: "buildings", firstgid: 61 },
  { file: "props", firstgid: 101 },
  { file: "interiors", firstgid: 133 },
  { file: "decals", firstgid: 145 },
  { file: "terrain-rivervale-append", firstgid: 177 },
  { file: "buildings-rivervale-append-1", firstgid: 185 },
  { file: "buildings-rivervale-append-2", firstgid: 217 },
  { file: "props-rivervale-append", firstgid: 249 },
  { file: "tiles-v1.4-extras", firstgid: 265 },
]

const GRASS = G.terrain(0)
const COBBLE = G.terrain(3)
const SAND = G.terrain(4)
const QUAY = G.terrain(6)
const WATER_FILL = G.water(0)
const WATER_SHALLOW = G.water(3)

/** Props that read as repeating “wall” bands in screenshots (fence/crate rows). */
export const EDGE_WALL_PROP_GIDS = new Set([
  G.props(0),
  G.props(4),
  G.props(5),
  G.props(6),
  G.props(28),
])

const FACADE_WALL_GIDS = new Set([
  G.buildings(16),
  G.buildings(17),
  G.buildings(18),
  G.buildings(21),
  G.buildings(22),
  G.buildings(24),
  G.buildings(25),
  G.buildings(26),
  G.buildings(29),
])

const ROOF_START_GIDS = new Set([
  G.buildings(5),
  G.buildings(13),
  G.buildingsRv1(0),
  G.buildingsRv1(4),
  G.buildingsRv2(0),
  G.buildingsRv2(4),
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

function hash2(col: number, row: number): number {
  return (col * 17 + row * 31) % 100
}

function hubChunkBounds(): { c0: number; c1: number; r0: number; r1: number } {
  return { c0: SCENE_COLS, c1: SCENE_COLS * 2 - 1, r0: SCENE_ROWS, r1: SCENE_ROWS * 2 - 1 }
}

function isWaterGid(gid: number): boolean {
  return gid >= G.water(0) && gid <= G.water(19)
}

export function loadEmbeddedTilesetsFromSample(): unknown[] {
  return TILESET_PACK.map(({ file, firstgid }) => {
    const tsjPath = join(process.cwd(), "public/world/tilesets/v1.4/rivervale-harbor", `${file}.tsj`)
    const tileset = JSON.parse(readFileSync(tsjPath, "utf8")) as Record<string, unknown>
    tileset.firstgid = firstgid
    tileset.image = `/world/tilesets/v1.4/rivervale-harbor/${file}.png`
    if (file === "props") {
      tileset.tilecount = 32
      tileset.imageheight = 256
    }
    delete tileset.source
    return tileset
  })
}

function fillHash(col: number, row: number): number {
  let n = Math.imul(col + 1, 374761393) ^ Math.imul(row + 1, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return (n >>> 0) % 100
}

function fillGround(layers: Layers, gid: number) {
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      // Keep one ground material, but mix variants so no tile id covers most of the layer.
      const h = fillHash(col, row)
      let tile = gid
      if (gid === GRASS) tile = h < 46 ? GRASS : h < 74 ? G.terrain(1) : G.terrain(32)
      if (gid === SAND) tile = h < 48 ? SAND : h < 76 ? G.terrain(5) : G.terrain(38)
      setTile(layers, "ground", col, row, tile)
    }
  }
}

function scatterDecals(layers: Layers, water: boolean[][]) {
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (water[row]?.[col]) continue
      if (getTile(layers, "buildings", col, row) || getTile(layers, "props", col, row)) continue
      if (hash2(col, row) >= 8) continue
      const ground = getTile(layers, "ground", col, row)
      if (ground === GRASS || ground === G.terrain(1) || ground === G.terrain(32)) {
        setTile(layers, "decals", col, row, G.decals(hash2(col, row) % 2 === 0 ? 9 : 8))
      } else if (ground === SAND || ground === G.terrain(5) || ground === G.terrain(38)) {
        setTile(layers, "decals", col, row, G.decals(11))
      } else if (ground === COBBLE && hash2(col, row) < 4) {
        setTile(layers, "decals", col, row, G.decals(18))
      }
    }
  }
}

function shoreGid(
  landN: boolean,
  landS: boolean,
  landE: boolean,
  landW: boolean,
  quay: boolean,
): number {
  const n = quay ? 12 : 4
  const s = quay ? 13 : 5
  const e = quay ? 14 : 6
  const w = quay ? 15 : 7
  if (landN && landW && !landS && !landE) return G.water(quay ? n : 8)
  if (landN && landE && !landS && !landW) return G.water(quay ? n : 9)
  if (landS && landW && !landN && !landE) return G.water(quay ? s : 10)
  if (landS && landE && !landN && !landW) return G.water(quay ? s : 11)
  if (landN && !landS) return G.water(n)
  if (landS && !landN) return G.water(s)
  if (landE && !landW) return G.water(e)
  if (landW && !landE) return G.water(w)
  if (landN || landS || landE || landW) return WATER_SHALLOW
  return WATER_FILL
}

function waterContinues(water: boolean[][], col: number, row: number): boolean {
  if (row < 0 || col < 0 || row >= REGION_ROWS || col >= REGION_COLS) return true
  return water[row]?.[col] === true
}

function paintWater(layers: Layers, water: boolean[][], quayRows: Set<number>) {
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (!water[row]?.[col]) continue
      // Map edges are open water, not land. Shore tiles belong only on land-facing sides.
      const landN = !waterContinues(water, col, row - 1)
      const landS = !waterContinues(water, col, row + 1)
      const landE = !waterContinues(water, col + 1, row)
      const landW = !waterContinues(water, col - 1, row)
      const quay = quayRows.has(row - 1) || quayRows.has(row)
      const edge = landN || landS || landE || landW
      setTile(layers, "ground", col, row, edge ? WATER_SHALLOW : WATER_FILL)
      setTile(
        layers,
        "water_and_edges",
        col,
        row,
        edge ? shoreGid(landN, landS, landE, landW, quay && landN) : 0,
      )
    }
  }
}

function sprinkleGrassVariants(layers: Layers, water: boolean[][]) {
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (water[row]?.[col]) continue
      if (getTile(layers, "ground", col, row) !== GRASS) continue
      if (hash2(col, row) !== 3) continue
      setTile(layers, "ground", col, row, G.terrain(1))
    }
  }
}

function paintBeach(layers: Layers, water: boolean[][], depth: number, bankGid = SAND) {
  const dist = Array.from({ length: REGION_ROWS }, () => Array.from({ length: REGION_COLS }, () => 99))
  const q: Array<{ col: number; row: number }> = []
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (!water[row]?.[col]) continue
      dist[row]![col] = 0
      q.push({ col, row })
    }
  }
  let head = 0
  while (head < q.length) {
    const { col, row } = q[head++]!
    const d = dist[row]![col]!
    if (d >= depth) continue
    for (const [dc, dr] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ] as const) {
      const nc = col + dc
      const nr = row + dr
      if (nc < 0 || nr < 0 || nc >= REGION_COLS || nr >= REGION_ROWS) continue
      if (dist[nr]![nc]! <= d + 1) continue
      dist[nr]![nc] = d + 1
      q.push({ col: nc, row: nr })
    }
  }
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      const d = dist[row]![col]!
      if (d < 1 || d > depth) continue
      if (water[row]?.[col]) continue
      const ground = getTile(layers, "ground", col, row)
      if (ground === QUAY || ground === COBBLE) continue
      setTile(layers, "ground", col, row, bankGid)
    }
  }
}

function stampStoneHouse(layers: Layers, col: number, row: number) {
  const tiles: Array<[number, number, number]> = [
    [0, 0, G.buildings(5)],
    [1, 0, G.buildings(0)],
    [2, 0, G.buildings(0)],
    [3, 0, G.buildings(0)],
    [4, 0, G.buildings(6)],
    [0, 1, G.buildings(3)],
    [1, 1, G.buildings(1)],
    [2, 1, G.buildings(32)],
    [3, 1, G.buildings(33)],
    [4, 1, G.buildings(4)],
    [0, 2, G.buildings(34)],
    [1, 2, G.buildings(2)],
    [2, 2, G.buildings(2)],
    [3, 2, G.buildings(2)],
    [4, 2, G.buildings(35)],
    [0, 3, G.buildings(24)],
    [1, 3, G.buildings(27)],
    [2, 3, G.buildings(25)],
    [3, 3, G.buildings(29)],
    [4, 3, G.buildings(26)],
    [0, 4, G.buildings(30)],
    [1, 4, G.buildings(28)],
    [2, 4, G.buildings(30)],
    [3, 4, G.buildings(30)],
    [4, 4, G.buildings(30)],
  ]
  for (const [dc, dr, gid] of tiles) setTile(layers, "buildings", col + dc, row + dr, gid)
  setTile(layers, "shadows_and_decals", col + 2, row, G.decals(0))
  setTile(layers, "shadows_and_decals", col + 1, row + 1, G.decals(1))
}

function stampTimberHouse(layers: Layers, col: number, row: number, wine: boolean) {
  const tl = wine ? 13 : 5
  const ridge = wine ? 8 : 0
  const left = wine ? 11 : 3
  const mid = wine ? 9 : 1
  const right = wine ? 12 : 4
  const gableL = wine ? 38 : 34
  const eave = wine ? 10 : 2
  const gableR = wine ? 39 : 35
  const tiles: Array<[number, number, number]> = [
    [0, 0, G.buildings(tl)],
    [1, 0, G.buildings(ridge)],
    [2, 0, G.buildings(ridge)],
    [3, 0, G.buildings(ridge)],
    [4, 0, G.buildings(ridge)],
    [5, 0, G.buildings(wine ? 12 : 6)],
    [0, 1, G.buildings(left)],
    [1, 1, G.buildings(mid)],
    [2, 1, G.buildings(wine ? 36 : 32)],
    [3, 1, G.buildings(wine ? 37 : 33)],
    [4, 1, G.buildings(mid)],
    [5, 1, G.buildings(right)],
    [0, 2, G.buildings(gableL)],
    [1, 2, G.buildings(eave)],
    [2, 2, G.buildings(eave)],
    [3, 2, G.buildings(eave)],
    [4, 2, G.buildings(eave)],
    [5, 2, G.buildings(gableR)],
    [0, 3, G.buildings(16)],
    [1, 3, G.buildings(21)],
    [2, 3, G.buildings(19)],
    [3, 3, G.buildings(17)],
    [4, 3, G.buildings(21)],
    [5, 3, G.buildings(18)],
    [0, 4, G.buildings(23)],
    [1, 4, G.buildings(23)],
    [2, 4, G.buildings(20)],
    [3, 4, G.buildings(23)],
    [4, 4, G.buildings(23)],
    [5, 4, G.buildings(23)],
  ]
  for (const [dc, dr, gid] of tiles) setTile(layers, "buildings", col + dc, row + dr, gid)
  setTile(layers, "shadows_and_decals", col + 3, row, G.decals(0))
  setTile(layers, "shadows_and_decals", col + 2, row + 1, G.decals(wine ? 2 : 1))
}

function stampTree(layers: Layers, col: number, row: number, pear: boolean) {
  if (getTile(layers, "buildings", col, row) || getTile(layers, "props", col, row)) return
  const tl = pear ? 18 : 16
  setTile(layers, "props", col, row, G.props(tl))
  setTile(layers, "props", col + 1, row, G.props(tl + 1))
  setTile(layers, "props", col, row + 1, G.props(tl + 8))
  setTile(layers, "props", col + 1, row + 1, G.props(tl + 9))
  setTile(layers, "decals", col, row + 1, G.decals(25))
}

function stampLamp(layers: Layers, col: number, row: number) {
  if (row < 1) return
  if (getTile(layers, "buildings", col, row) || getTile(layers, "buildings", col, row - 1)) return
  setTile(layers, "props", col, row - 1, G.props(2))
  setTile(layers, "props", col, row, G.props(3))
  setTile(layers, "shadows_and_decals", col, row, G.decals(27))
}

function stampRivervaleFacade(
  layers: Layers,
  col: number,
  row: number,
  sheet: "flagon" | "priory" | "toll" | "press",
) {
  const origin =
    sheet === "flagon"
      ? { gid: G.buildingsRv1, localCol: 0 }
      : sheet === "priory"
        ? { gid: G.buildingsRv1, localCol: 4 }
        : sheet === "toll"
          ? { gid: G.buildingsRv2, localCol: 0 }
          : { gid: G.buildingsRv2, localCol: 4 }
  for (let dr = 0; dr < 4; dr++) {
    for (let dc = 0; dc < 4; dc++) {
      const localId = dr * 8 + origin.localCol + dc
      setTile(layers, "buildings", col + dc, row + dr, origin.gid(localId))
    }
  }
}

function stampStall(layers: Layers, col: number, row: number) {
  setTile(layers, "props", col, row, G.props(14))
  setTile(layers, "props", col + 1, row, G.props(15))
  setTile(layers, "props", col, row + 1, G.props(20))
  setTile(layers, "props", col + 1, row + 1, G.props(21))
}

function grassDirtGid(n: boolean, s: boolean, e: boolean, w: boolean): number {
  if (n && e) return G.terrain(13)
  if (n && w) return G.terrain(12)
  if (s && e) return G.terrain(15)
  if (s && w) return G.terrain(14)
  if (n) return G.terrain(8)
  if (s) return G.terrain(9)
  if (e) return G.terrain(10)
  if (w) return G.terrain(11)
  return GRASS
}

function grassStoneGid(n: boolean, s: boolean, e: boolean, w: boolean): number {
  if (n && e) return G.terrain(21)
  if (n && w) return G.terrain(20)
  if (s && e) return G.terrain(23)
  if (s && w) return G.terrain(22)
  if (n) return G.terrain(16)
  if (s) return G.terrain(17)
  if (e) return G.terrain(18)
  if (w) return G.terrain(19)
  return GRASS
}

function paintPathMask(layers: Layers, path: boolean[][]) {
  const dirt = G.terrain(2)
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (!path[row]?.[col]) continue
      if (isWaterGid(getTile(layers, "ground", col, row))) continue
      setTile(layers, "ground", col, row, dirt)
    }
  }
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (path[row]?.[col]) continue
      if (getTile(layers, "ground", col, row) !== GRASS) continue
      const n = path[row - 1]?.[col] === true
      const s = path[row + 1]?.[col] === true
      const e = path[row]?.[col + 1] === true
      const w = path[row]?.[col - 1] === true
      if (n || s || e || w) setTile(layers, "ground", col, row, grassDirtGid(n, s, e, w))
    }
  }
}

function blendGrassToStone(layers: Layers) {
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (getTile(layers, "ground", col, row) !== GRASS) continue
      const n = getTile(layers, "ground", col, row - 1) === COBBLE
      const s = getTile(layers, "ground", col, row + 1) === COBBLE
      const e = getTile(layers, "ground", col + 1, row) === COBBLE
      const w = getTile(layers, "ground", col - 1, row) === COBBLE
      if (n || s || e || w) setTile(layers, "ground", col, row, grassStoneGid(n, s, e, w))
    }
  }
}

function markRect(mask: boolean[][], c0: number, r0: number, c1: number, r1: number) {
  for (let row = r0; row <= r1; row++) {
    for (let col = c0; col <= c1; col++) {
      if (row < 0 || col < 0 || row >= REGION_ROWS || col >= REGION_COLS) continue
      mask[row]![col] = true
    }
  }
}

function emptyMask(): boolean[][] {
  return Array.from({ length: REGION_ROWS }, () => Array.from({ length: REGION_COLS }, () => false))
}

export function computeMainPathMask(
  walkable: boolean[][],
  start: { tileX: number; tileY: number },
  targets: Array<{ tileX: number; tileY: number }>,
): boolean[][] {
  const mask = emptyMask()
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

function carvePath(path: boolean[][], points: Array<[number, number]>) {
  for (let i = 0; i < points.length - 1; i++) {
    let [c, r] = points[i]!
    const [tc, tr] = points[i + 1]!
    while (c !== tc || r !== tr) {
      if (r >= 0 && c >= 0 && r < REGION_ROWS && c < REGION_COLS) {
        path[r]![c] = true
        if (c + 1 < REGION_COLS) path[r]![c + 1] = true
      }
      if (c !== tc) c += c < tc ? 1 : -1
      else r += r < tr ? 1 : -1
    }
    if (tr >= 0 && tc >= 0 && tr < REGION_ROWS && tc < REGION_COLS) path[tr]![tc] = true
  }
}

function clearWalkable(layers: Layers, walkable: boolean[][]) {
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (!walkable[row]?.[col]) continue
      setTile(layers, "water_and_edges", col, row, 0)
      setTile(layers, "buildings", col, row, 0)
      if (isWaterGid(getTile(layers, "ground", col, row))) {
        setTile(layers, "ground", col, row, GRASS)
      }
    }
  }
}

function placeHotspotDressing(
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
    if (hs.id === "hs-crates") {
      setTile(layers, "props", rc, rr, G.props(28))
    } else if (hs.id === "hs-rope-seller") {
      stampStall(layers, rc, rr - 1)
    } else if (hs.id === "hs-tide-register") {
      setTile(layers, "props", rc, rr, G.props(23))
    } else if (hs.id === "hs-ferry-gangplank") {
      setTile(layers, "props", rc, rr, G.props(30))
    } else if (hs.id.startsWith("hs-exit-")) {
      stampLamp(layers, rc + 1, rr)
    } else if (hs.type === "npc") {
      setTile(layers, "decals", rc, rr, G.decals(7))
    }
  }
}

function paintHarbor(layers: Layers, walkable: boolean[][], scene: ExploreScene) {
  fillGround(layers, GRASS)
  const water = emptyMask()
  markRect(water, 0, 36, REGION_COLS - 1, REGION_ROWS - 1)

  const quayRows = new Set<number>([33, 34])
  for (let row = 33; row <= 34; row++) {
    for (let col = 6; col <= 89; col++) {
      if (water[row]?.[col]) continue
      setTile(layers, "ground", col, row, QUAY)
    }
  }
  for (let col = 6; col <= 89; col++) {
    if (!water[35]?.[col]) setTile(layers, "ground", col, 35, SAND)
  }

  for (let row = 20; row <= 32; row++) {
    for (let col = 8; col <= 87; col++) {
      setTile(layers, "ground", col, row, COBBLE)
    }
  }

  paintBeach(layers, water, 1)
  paintWater(layers, water, quayRows)
  sprinkleGrassVariants(layers, water)

  stampStoneHouse(layers, 26, 15)
  stampTimberHouse(layers, 34, 14, true)
  stampTimberHouse(layers, 44, 15, false)
  stampStoneHouse(layers, 54, 15)
  stampTimberHouse(layers, 63, 14, true)
  stampTimberHouse(layers, 73, 15, false)

  stampTree(layers, 24, 16, true)
  stampTree(layers, 24, 24, false)
  stampTree(layers, 78, 16, false)
  stampTree(layers, 78, 24, true)
  stampTree(layers, 12, 10, false)
  stampTree(layers, 16, 6, true)
  stampTree(layers, 68, 6, false)
  stampTree(layers, 86, 8, true)
  stampTree(layers, 10, 22, true)
  stampTree(layers, 88, 22, false)
  stampTree(layers, 40, 8, true)
  stampTree(layers, 58, 7, false)

  stampStall(layers, 26, 26)
  setTile(layers, "props", 32, 28, G.props(0))
  setTile(layers, "props", 33, 28, G.props(1))
  setTile(layers, "props", 48, 27, G.props(29))
  setTile(layers, "props", 66, 28, G.props(28))
  setTile(layers, "props", 67, 29, G.props(7))
  setTile(layers, "props", 38, 32, G.props(1))
  setTile(layers, "props", 60, 32, G.props(0))
  setTile(layers, "props", 40, 34, G.props(8))
  setTile(layers, "props", 41, 34, G.props(9))
  setTile(layers, "props", 42, 34, G.props(10))
  setTile(layers, "props", 50, 40, G.props(12))
  setTile(layers, "props", 51, 40, G.props(13))
  setTile(layers, "props", 33, 39, G.props(11))
  setTile(layers, "props", 62, 41, G.props(11))

  for (const col of [14, 28, 42, 56, 70, 82]) stampLamp(layers, col, 31)

  placeHotspotDressing(layers, scene, 1, 1)
  blendGrassToStone(layers)
  scatterDecals(layers, water)
  clearWalkable(layers, walkable)

  for (let row = 33; row <= 34; row++) {
    for (let col = 6; col <= 89; col++) {
      if (water[row]?.[col]) continue
      setTile(layers, "ground", col, row, QUAY)
    }
  }
  for (let col = 6; col <= 89; col++) {
    if (!water[35]?.[col]) setTile(layers, "ground", col, 35, SAND)
  }
}

function paintRivervale(layers: Layers, walkable: boolean[][], scene: ExploreScene) {
  fillGround(layers, GRASS)
  const water = emptyMask()
  // Wide rivers on the visible left/right of the camera, not 1-tile stripes.
  markRect(water, 20, 0, 27, REGION_ROWS - 1)
  markRect(water, 68, 0, 75, REGION_ROWS - 1)

  const path = emptyMask()
  carvePath(path, [
    [48, 8],
    [48, 22],
    [48, 33],
    [48, 46],
  ])
  carvePath(path, [
    [27, 28],
    [48, 28],
    [68, 28],
  ])
  carvePath(path, [
    [35, 21],
    [35, 28],
  ])
  carvePath(path, [
    [43, 21],
    [43, 28],
  ])
  carvePath(path, [
    [53, 21],
    [53, 28],
  ])
  carvePath(path, [
    [62, 21],
    [62, 28],
  ])

  paintBeach(layers, water, 2, G.terrainRv(4))
  paintWater(layers, water, new Set())
  paintPathMask(layers, path)

  // Bridge stone decks across both rivers where the crossroads meet town.
  const bridgeStone = G.terrainRv(0)
  for (let col = 19; col <= 29; col++) {
    setTile(layers, "ground", col, 28, bridgeStone)
    setTile(layers, "ground", col, 29, bridgeStone)
    setTile(layers, "water_and_edges", col, 28, 0)
    setTile(layers, "water_and_edges", col, 29, 0)
    water[28]![col] = false
    water[29]![col] = false
  }
  for (let col = 66; col <= 76; col++) {
    setTile(layers, "ground", col, 28, bridgeStone)
    setTile(layers, "ground", col, 29, bridgeStone)
    setTile(layers, "water_and_edges", col, 28, 0)
    setTile(layers, "water_and_edges", col, 29, 0)
    water[28]![col] = false
    water[29]![col] = false
  }
  // Bridge decks are land now, so the water beside them needs a fresh shore pass.
  paintWater(layers, water, new Set())
  sprinkleGrassVariants(layers, water)

  // Orchard and meadow stay grass. The lane and meadow tiles read as checker fills.
  for (let row = 40; row <= 46; row++) {
    for (let col = 8; col <= 16; col++) {
      if (water[row]?.[col]) continue
      if (hash2(col, row) < 18) setTile(layers, "decals", col, row, G.decals(hash2(col, row) % 2 === 0 ? 9 : 8))
    }
  }
  for (let row = 4; row <= 8; row++) {
    for (let col = 80; col <= 90; col++) {
      if (hash2(col, row) < 22) setTile(layers, "decals", col, row, G.decals(10))
    }
  }

  stampRivervaleFacade(layers, 40, 16, "priory")
  stampRivervaleFacade(layers, 28, 21, "toll")
  stampRivervaleFacade(layers, 64, 18, "flagon")
  stampRivervaleFacade(layers, 58, 42, "press")
  stampTimberHouse(layers, 32, 16, false)
  stampTimberHouse(layers, 52, 16, true)
  stampStoneHouse(layers, 33, 36)
  stampTimberHouse(layers, 52, 36, true)

  stampTree(layers, 30, 12, true)
  stampTree(layers, 30, 26, false)
  stampTree(layers, 70, 12, false)
  stampTree(layers, 70, 22, true)
  stampTree(layers, 30, 40, false)
  stampTree(layers, 64, 40, true)
  stampTree(layers, 38, 6, true)
  stampTree(layers, 56, 6, false)
  stampTree(layers, 8, 10, false)
  stampTree(layers, 6, 22, true)
  stampTree(layers, 86, 14, true)
  stampTree(layers, 88, 30, false)
  stampTree(layers, 10, 32, true)
  stampTree(layers, 84, 42, false)
  stampTree(layers, 40, 44, false)
  stampTree(layers, 56, 45, true)

  setTile(layers, "props", 34, 26, G.props(22))
  setTile(layers, "props", 62, 26, G.props(22))
  stampLamp(layers, 44, 27)
  stampLamp(layers, 52, 27)
  stampLamp(layers, 48, 22)
  stampLamp(layers, 48, 34)

  placeHotspotDressing(layers, scene, 1, 1)
  scatterDecals(layers, water)
  clearWalkable(layers, walkable)

  // Restore dirt paths on walkable hub after any accidental overwrite.
  paintPathMask(layers, path)
  clearWalkable(layers, walkable)
  dressRivervaleLandmarks(layers, water)
}

function dressRivervaleLandmarks(layers: Layers, water: boolean[][]) {
  const rail = G.propsRv(1)
  const lantern = G.propsRv(2)
  // Rails sit on the water edge so the two-tile bridge deck stays walkable.
  for (let col = 20; col <= 27; col++) {
    setTile(layers, "props", col, 27, rail)
  }
  for (let col = 68; col <= 75; col++) {
    setTile(layers, "props", col, 27, rail)
  }
  setTile(layers, "props", 19, 28, G.propsRv(0))
  setTile(layers, "props", 28, 28, G.propsRv(0))
  setTile(layers, "props", 67, 28, G.propsRv(0))
  setTile(layers, "props", 76, 28, G.propsRv(0))
  setTile(layers, "props", 19, 29, lantern)
  setTile(layers, "props", 28, 29, lantern)
  setTile(layers, "props", 67, 29, lantern)
  setTile(layers, "props", 76, 29, lantern)

  // Hotspot props sit on stand tiles, which are walkable, so they are placed after the clear pass.
  setTile(layers, "props", 37, 26, G.propsRv(3))
  setTile(layers, "props", 39, 26, G.propsRv(11))
  setTile(layers, "props", 40, 26, G.propsRv(12))
  setTile(layers, "props", 48, 26, G.propsRv(1))
  setTile(layers, "props", 56, 31, G.propsRv(4))
  setTile(layers, "props", 42, 32, G.propsRv(7))

  setTile(layers, "props", 22, 24, G.propsRv(8))
  setTile(layers, "props", 23, 24, G.propsRv(9))
  setTile(layers, "props", 76, 36, G.propsRv(13))
  setTile(layers, "props", 77, 36, G.propsRv(14))
  setTile(layers, "props", 36, 34, G.propsRv(5))

  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (water[row]?.[col]) continue
      if (getTile(layers, "ground", col, row) !== G.terrainRv(4)) continue
      if (getTile(layers, "props", col, row) || getTile(layers, "buildings", col, row)) continue
      if (hash2(col, row) >= 12) continue
      setTile(layers, "props", col, row, G.propsRv(15))
    }
  }
}

function layerToTiled(
  layer: string,
  id: number,
  data: number[],
  width = REGION_COLS,
  height = REGION_ROWS,
  opacity = 1,
) {
  return {
    id,
    name: layer,
    type: "tilelayer",
    visible: opacity > 0,
    opacity,
    x: 0,
    y: 0,
    width,
    height,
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
  const walkable = buildCollisionForRegion(regionJson, sceneMap).walkable
  const layers = emptyLayers()
  const hub = regionJson.chunks[0]
  const scene = hub ? sceneMap.get(hub.locationId) : undefined
  if (!scene) throw new Error(`world2d_missing_scene:${regionId}`)

  if (regionId === "harbor_estuary") paintHarbor(layers, walkable, scene)
  else paintRivervale(layers, walkable, scene)

  const tilesets = loadEmbeddedTilesetsFromSample()
  const contract = splitPaintedLayers(layers, tilesets as TilesetLike[], REGION_COLS, REGION_ROWS)
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (!walkable[row]?.[col]) contract.collision[row * REGION_COLS + col] = COLLISION_GID
    }
  }
  const objects = regionObjects(regionId, scene, contract)
  return {
    regionId,
    map: assembleContractMap(REGION_COLS, REGION_ROWS, contract, objects, tilesets),
  }
}

export function buildAllRegionMaps(): GeneratedRegionMap[] {
  // Region maps are Lyra's authored files. The generator only builds interiors and the sample.
  return [
    generateInteriorMap("lantern_lark"),
    generateInteriorMap("tarnished_flagon"),
    convertSampleMap(),
  ]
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
        type.startsWith("int_wall") ||
        type.endsWith("_part")
      ) {
        blocked.add(first + tile.id)
      }
    }
  }
  return blocked
}

function isFillGid(gid: number): boolean {
  return (
    gid === GRASS ||
    gid === G.terrain(1) ||
    gid === G.terrain(2) ||
    gid === COBBLE ||
    gid === SAND ||
    gid === G.terrain(32) ||
    gid === G.terrainRv(0) ||
    gid === G.terrainRv(4) ||
    gid === G.terrainRv(6) ||
    gid === G.terrainRv(7)
  )
}

export function detectGroundCheckerboard(
  map: { layers: Array<{ name: string; data?: number[] }> },
): string[] {
  const ground = map.layers.find((l) => l.name === "ground")
  if (!ground?.data) return []
  const errors: string[] = []
  const data = ground.data
  if (!data) return []
  for (let row = 0; row < REGION_ROWS - 1; row++) {
    for (let col = 0; col < REGION_COLS - 1; col++) {
      const a = data[idx(col, row)] ?? 0
      const b = data[idx(col + 1, row)] ?? 0
      const c = data[idx(col, row + 1)] ?? 0
      const d = data[idx(col + 1, row + 1)] ?? 0
      if (!isFillGid(a) || !isFillGid(b) || !isFillGid(c) || !isFillGid(d)) continue
      if (a === d && b === c && a !== b) {
        errors.push(`ground_checker_2x2:${col},${row}:${a}/${b}`)
      }
    }
  }
  // Sparse grass variants can form a few 2x2 pairs. A checker fill repeats across the map.
  const windows = (REGION_COLS - 1) * (REGION_ROWS - 1)
  return errors.length > Math.max(12, Math.floor(windows * 0.08)) ? errors : []
}

export function detectAdjacentBuildingStamps(
  map: { layers: Array<{ name: string; data?: number[] }> },
): string[] {
  const buildings = map.layers.find((l) => l.name === "above") ?? map.layers.find((l) => l.name === "buildings")
  if (!buildings?.data) return []
  const errors: string[] = []
  const data = buildings.data
  const starts: Array<{ col: number; row: number }> = []
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (ROOF_START_GIDS.has(data[idx(col, row)] ?? 0)) starts.push({ col, row })
    }
  }
  for (let i = 0; i < starts.length; i++) {
    for (let j = i + 1; j < starts.length; j++) {
      const a = starts[i]!
      const b = starts[j]!
      if (a.row !== b.row) continue
      const gap = Math.abs(a.col - b.col)
      if (gap > 0 && gap < 6) {
        errors.push(`adjacent_building_stamp:${a.col},${a.row}:${b.col},${b.row}`)
      }
    }
  }
  return errors
}

export function detectRepeatedFacadeWalls(
  map: { layers: Array<{ name: string; data?: number[] }> },
): string[] {
  const buildings = map.layers.find((l) => l.name === "decor") ?? map.layers.find((l) => l.name === "buildings")
  if (!buildings?.data) return []
  const errors: string[] = []
  const data = buildings.data
  for (let row = 0; row < REGION_ROWS; row++) {
    let runGid = 0
    let runLen = 0
    for (let col = 0; col < REGION_COLS; col++) {
      const gid = data[idx(col, row)] ?? 0
      const facade = FACADE_WALL_GIDS.has(gid)
      if (facade && gid === runGid) runLen++
      else {
        if (runLen >= 6) errors.push(`facade_wall_run:${row}:${col - runLen}:len${runLen}`)
        runGid = facade ? gid : 0
        runLen = facade ? 1 : 0
      }
    }
    if (runLen >= 6) errors.push(`facade_wall_run:${row}:${REGION_COLS - runLen}:len${runLen}`)
  }
  errors.push(...detectAdjacentBuildingStamps(map))
  return errors
}

export function detectEdgeWallRows(
  map: { layers: Array<{ name: string; data?: number[] }> },
): string[] {
  const props = map.layers.find((l) => l.name === "decor") ?? map.layers.find((l) => l.name === "props")
  if (!props?.data) return []
  const errors: string[] = []
  const h = hubChunkBounds()
  const scanRows = new Set<number>([
    0, 1, 2,
    REGION_ROWS - 3, REGION_ROWS - 2, REGION_ROWS - 1,
    h.r0, h.r0 + 1, h.r0 + 2, h.r0 + 3,
    h.r1 - 2, h.r1 - 1, h.r1,
  ])
  for (const row of scanRows) {
    let run = 0
    let wallCount = 0
    for (let col = 0; col < REGION_COLS; col++) {
      const gid = props.data?.[idx(col, row)] ?? 0
      if (EDGE_WALL_PROP_GIDS.has(gid)) {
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
  map: { tilesets: unknown[]; layers: Array<{ name: string; data?: number[]; type?: string }> },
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
    if (!layer.data) continue
    for (const gid of layer.data) {
      if (!gid) continue
      usedGids.add(gid)
      if (gid > maxGid || !gidToSet.has(gid)) errors.push(`orphan_gid:${layer.name}:${gid}`)
    }
  }
  if (usedGids.size < minDistinct) errors.push(`too_few_tiles:${usedGids.size}`)

  for (const layer of map.layers) {
    if (layer.name !== "water_and_edges" && layer.name !== "buildings" && layer.name !== "decor" && layer.name !== "above") continue
    if (!layer.data) continue
    for (let row = 0; row < REGION_ROWS; row++) {
      for (let col = 0; col < REGION_COLS; col++) {
        const gid = layer.data[idx(col, row)] ?? 0
        if (!gid || gid >= G.props(0) && gid < G.interiors(0)) continue
        if (!blockedGids.has(gid) && !isFacadeRoofGid(gid) && !(gid >= G.buildingsRv1(0) && gid < G.buildingsRv2(0) + 32)) continue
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
    if (!collisionWalkable[warp.tileY]?.[warp.tileX]) errors.push(`warp_blocked:${warp.id}`)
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

type ContractLayers = {
  ground: number[]
  decor: number[]
  collision: number[]
  above: number[]
}

type TilesetLike = {
  name?: string
  firstgid?: number
  tilecount?: number
  tiles?: Array<{ id: number; type?: string; animation?: unknown }>
}

type MapProp = { name: string; type: string; value: string | number | boolean }

type MapObject = {
  id: number
  name: string
  type: string
  class: string
  x: number
  y: number
  width: number
  height: number
  rotation: number
  visible: boolean
  properties: MapProp[]
}

const QUEST_BY_NPC: Record<string, Record<string, string>> = {
  harbor_estuary: {
    "ysra-venn": "q-harbor-ysra-crossing",
    "orren-vale": "q-harbor-orren-star",
    "corwin-tamsell": "q-harbor-concord-star-ledger",
  },
  rivervale: {
    "kael-thornmantle": "q-rv-bridge-ledger",
    "corwin-tamsell": "q-rv-crown-toll-audit",
    "cael-maren": "q-rv-cael-treaty-debts",
    "tomas-briar": "q-rv-tomas-wolf-moon",
  },
}

const SPRITE_BY_NPC: Record<string, string> = {
  "ysra-venn": "mira",
  "orren-vale": "doran",
  "nerissa-tide": "selene",
  "gran-hesk": "npc-gran-hesk",
  "prior-aldrin": "npc-prior-aldrin",
  "seraphine-dumont": "npc-seraphine-dumont",
}

function tileTypeMap(tilesets: TilesetLike[]): Map<number, string> {
  const types = new Map<number, string>()
  for (const ts of tilesets) {
    const first = ts.firstgid ?? 1
    for (const tile of ts.tiles ?? []) types.set(first + tile.id, tile.type ?? "")
  }
  return types
}

function isRoofType(type: string): boolean {
  return type.startsWith("roof_") || type.startsWith("awning_")
}

function isCanopyType(type: string): boolean {
  return type.includes("tree_") && (type.endsWith("_tl") || type.endsWith("_tr"))
}

function isWaterType(type: string): boolean {
  return type.startsWith("water_") || type.startsWith("shore_") || type.startsWith("quay_water")
}

function isPathGid(gid: number): boolean {
  return (
    gid === G.terrain(2) ||
    (gid >= G.terrain(8) && gid <= G.terrain(23))
  )
}

function isFacadeRoofGid(gid: number): boolean {
  for (const first of [G.buildingsRv1(0), G.buildingsRv2(0)]) {
    if (gid >= first && gid < first + 32 && gid - first < 16) return true
  }
  return false
}

function isAwningGid(gid: number): boolean {
  return gid === G.props(2) || gid === G.props(14) || gid === G.props(15)
}

function splitPaintedLayers(
  layers: Layers,
  tilesets: TilesetLike[],
  width: number,
  height: number,
): ContractLayers {
  const types = tileTypeMap(tilesets)
  const size = width * height
  const out: ContractLayers = {
    ground: Array.from({ length: size }, () => 0),
    decor: Array.from({ length: size }, () => 0),
    collision: Array.from({ length: size }, () => 0),
    above: Array.from({ length: size }, () => 0),
  }
  for (let i = 0; i < size; i++) {
    const ground = layers.ground[i] ?? 0
    const shore = layers.water_and_edges[i] ?? 0
    const building = layers.buildings[i] ?? 0
    const prop = layers.props[i] ?? 0
    const decal = layers.decals[i] || layers.shadows_and_decals[i] || 0
    const groundType = types.get(shore || ground) ?? ""
    if (isPathGid(ground)) {
      out.ground[i] = GRASS
      out.decor[i] = ground
    } else {
      out.ground[i] = shore || ground
    }
    if (building) {
      const type = types.get(building) ?? ""
      if (isRoofType(type) || isFacadeRoofGid(building)) out.above[i] = building
      else out.decor[i] = building
      out.collision[i] = COLLISION_GID
    }
    if (prop) {
      const type = types.get(prop) ?? ""
      if (isCanopyType(type) || isAwningGid(prop)) out.above[i] = prop
      else {
        out.decor[i] = prop
        if (type !== "bank_reeds" && type !== "lantern_glow_pool" && type !== "reserved_empty") {
          out.collision[i] = COLLISION_GID
        }
      }
    } else if (decal && !out.decor[i]) {
      out.decor[i] = decal
    }
    if (isWaterType(groundType) || isWaterType(types.get(out.ground[i] ?? 0) ?? "")) {
      out.collision[i] = COLLISION_GID
    }
  }
  return out
}

function prop(name: string, value: string | number | boolean): MapProp {
  const type = typeof value === "boolean" ? "bool" : typeof value === "number" ? "int" : "string"
  return { name, type, value }
}

function mapObject(
  id: number,
  kind: string,
  name: string,
  tileX: number,
  tileY: number,
  properties: MapProp[],
): MapObject {
  return {
    id,
    name,
    type: kind,
    class: kind,
    x: tileX * TILE_PX,
    y: (tileY + 1) * TILE_PX,
    width: TILE_PX,
    height: TILE_PX,
    rotation: 0,
    visible: true,
    properties: [prop("tile_x", tileX), prop("tile_y", tileY), ...properties],
  }
}

function clearCollision(layers: ContractLayers, width: number, tileX: number, tileY: number) {
  if (tileX < 0 || tileY < 0 || tileX >= width) return
  const i = tileY * width + tileX
  if (i >= 0 && i < layers.collision.length) layers.collision[i] = 0
}

function sceneTile(x: number, y: number): { tileX: number; tileY: number } {
  const { col, row } = normPointToSceneTile(x, y)
  return { tileX: SCENE_COLS + col, tileY: SCENE_ROWS + row }
}

function regionObjects(
  regionId: "harbor_estuary" | "rivervale",
  scene: ExploreScene,
  layers: ContractLayers,
): MapObject[] {
  const objects: MapObject[] = []
  let id = 1
  const add = (kind: string, name: string, tileX: number, tileY: number, properties: MapProp[]) => {
    objects.push(mapObject(id++, kind, name, tileX, tileY, properties))
    if (kind !== "light" && kind !== "ambient") clearCollision(layers, REGION_COLS, tileX, tileY)
  }

  const locationId = regionId === "harbor_estuary" ? "loc-harbor-docks" : "loc-lantern-bridge"
  if (regionId === "harbor_estuary") {
    const spawnX = Math.floor(0.42 * REGION_COLS)
    const spawnY = Math.floor(0.66 * REGION_ROWS)
    add("spawn", "default", spawnX, spawnY, [prop("id", "default")])
    add("spawn", "from-rivervale", 42, 32, [prop("id", "from-rivervale")])
    add("spawn", "from-lantern-lark", 41, 29, [prop("id", "from-lantern-lark")])
    add("spawn", "from-boat", 50, 34, [prop("id", "from-boat")])
    add("travel", "upriver", 42, 32, [
      prop("target_map", "rivervale"),
      prop("target_spawn", "from-harbor"),
      prop("label", "Sail upriver to Rivervale"),
    ])
    const gangplank = scene.hotspots.find((h) => h.id === "hs-ferry-gangplank")
    const boatTile = gangplank ? sceneTile(gangplank.standAt.x, gangplank.standAt.y) : { tileX: 42, tileY: 32 }
    add("travel", "harbor-boat", boatTile.tileX, boatTile.tileY + 1, [
      prop("target_map", "rivervale"),
      prop("target_spawn", "from-boat"),
      prop("label", "Harbor boat to Rivervale"),
    ])
    add("travel", "north-road", 48, 1, [
      prop("target_map", "rivervale"),
      prop("target_spawn", "from-harbor"),
      prop("label", "North road to Rivervale"),
    ])
    const lark = scene.hotspots.find((h) => h.id === "hs-exit-lantern-lark")
    const larkTile = lark ? sceneTile(lark.standAt.x, lark.standAt.y) : { tileX: 41, tileY: 28 }
    add("door", "lantern-lark", larkTile.tileX, larkTile.tileY, [
      prop("target_map", "lantern_lark"),
      prop("target_spawn", "entry"),
      prop("locked", false),
      prop("label", "Lantern & Lark"),
      prop("hotspot_id", "hs-exit-lantern-lark"),
      prop("location_id", "loc-harbor-docks"),
      prop("target_location_id", "loc-lantern-lark"),
    ])
    add("sign", "quay-sign", 36, 31, [prop("text", "Lantern Quay. Boats leave for Rivervale from the east slip.")])
    add("chest", "dock-crates", 38, 30, [prop("loot_id", "i-honey-cakes"), prop("once", true)])
    add("ambient", "harbor-water", 48, 40, [prop("sound", "harbor-waves"), prop("radius_tiles", 8)])
  } else {
    add("spawn", "default", 48, 29, [prop("id", "default")])
    add("spawn", "from-harbor", 48, 33, [prop("id", "from-harbor")])
    add("spawn", "from-boat", 48, 34, [prop("id", "from-boat")])
    add("spawn", "from-flagon", 60, 29, [prop("id", "from-flagon")])
    add("travel", "downriver", 48, 33, [
      prop("target_map", "harbor_estuary"),
      prop("target_spawn", "from-rivervale"),
      prop("label", "Downriver to the Harbor"),
    ])
    add("travel", "south-road", 48, 52, [
      prop("target_map", "harbor_estuary"),
      prop("target_spawn", "from-rivervale"),
      prop("label", "South road to the Harbor"),
    ])
    const flagon = scene.hotspots.find((h) => h.id === "hs-exit-tarnished-flagon")
    const flagonTile = flagon ? sceneTile(flagon.standAt.x, flagon.standAt.y) : { tileX: 61, tileY: 28 }
    add("door", "tarnished-flagon", flagonTile.tileX, flagonTile.tileY, [
      prop("target_map", "tarnished_flagon"),
      prop("target_spawn", "entry"),
      prop("locked", false),
      prop("label", "Tarnished Flagon"),
      prop("hotspot_id", "hs-exit-tarnished-flagon"),
      prop("location_id", "loc-lantern-bridge"),
      prop("target_location_id", "loc-tarnished-flagon"),
    ])
    add("sign", "bridge-sign", 46, 28, [prop("text", "Lantern Bridge. Tolls are chalked on the slate by the west stair.")])
    add("chest", "coin-tray", 39, 26, [prop("loot_id", "i-rv-blank-toll-coin"), prop("once", true)])
    add("ambient", "river", 24, 30, [prop("sound", "river-current"), prop("radius_tiles", 6)])
  }

  for (const hs of scene.hotspots) {
    const tile = sceneTile(hs.standAt.x, hs.standAt.y)
    add("hotspot", hs.id, tile.tileX, tile.tileY, [
      prop("hotspot_id", hs.id),
      prop("location_id", locationId),
      prop("label", hs.label ?? hs.id),
    ])
  }

  for (const npc of scene.npcSpawns) {
    const tile = sceneTile(npc.at.x, npc.at.y)
    const behavior = npc.npcId === "corwin-tamsell" || npc.npcId === "tomas-briar" ? "patrol" : "wander"
    const path =
      behavior === "patrol"
        ? `${tile.tileX},${tile.tileY};${tile.tileX + 2},${tile.tileY};${tile.tileX + 2},${tile.tileY + 1}`
        : ""
    add("npc", npc.npcId, tile.tileX, tile.tileY, [
      prop("npc_id", npc.npcId),
      prop("sprite", SPRITE_BY_NPC[npc.npcId] ?? "npc-marker"),
      prop("behavior", behavior),
      prop("radius_tiles", behavior === "wander" ? 2 : 0),
      prop("path", path),
    ])
    const questId = QUEST_BY_NPC[regionId]?.[npc.npcId]
    if (questId) {
      add("quest_giver", `${npc.npcId}-quest`, tile.tileX, tile.tileY, [
        prop("npc_id", npc.npcId),
        prop("quest_id", questId),
      ])
    }
  }

  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      const gid = layers.decor[row * REGION_COLS + col] ?? 0
      if (gid === G.props(3) || gid === G.propsRv(2)) {
        add("light", `lamp-${col}-${row}`, col, row, [prop("kind", "lamp")])
      }
    }
  }
  return objects
}

function assembleContractMap(
  width: number,
  height: number,
  layers: ContractLayers,
  objects: MapObject[],
  tilesets: unknown[],
) {
  return {
    compressionlevel: -1,
    height,
    width,
    infinite: false,
    orientation: "orthogonal",
    renderorder: "right-down",
    tiledversion: "1.11.0",
    tileheight: TILE_PX,
    tilewidth: TILE_PX,
    type: "map",
    version: "1.10",
    nextlayerid: 6,
    nextobjectid: objects.length + 1,
    layers: [
      layerToTiled("ground", 1, layers.ground, width, height),
      layerToTiled("decor", 2, layers.decor, width, height),
      layerToTiled("collision", 3, layers.collision, width, height, 0),
      layerToTiled("above", 4, layers.above, width, height),
      {
        id: 5,
        name: "objects",
        type: "objectgroup",
        visible: true,
        opacity: 1,
        x: 0,
        y: 0,
        draworder: "topdown",
        objects,
      },
    ],
    tilesets,
  }
}

function blankInterior(): ContractLayers {
  const size = INTERIOR_COLS * INTERIOR_ROWS
  return {
    ground: Array.from({ length: size }, () => G.interiors(0)),
    decor: Array.from({ length: size }, () => 0),
    collision: Array.from({ length: size }, () => 0),
    above: Array.from({ length: size }, () => 0),
  }
}

function setInterior(layers: ContractLayers, layer: keyof ContractLayers, col: number, row: number, gid: number) {
  if (col < 0 || row < 0 || col >= INTERIOR_COLS || row >= INTERIOR_ROWS) return
  layers[layer][row * INTERIOR_COLS + col] = gid
}

function paintInteriorShell(layers: ContractLayers, stone: boolean) {
  const wallTop = G.interiors(stone ? 6 : 4)
  const wallBase = G.interiors(stone ? 7 : 5)
  const floor = G.interiors(stone ? 2 : 0)
  const warm = G.interiors(stone ? 3 : 1)
  for (let row = 0; row < INTERIOR_ROWS; row++) {
    for (let col = 0; col < INTERIOR_COLS; col++) {
      const i = row * INTERIOR_COLS + col
      const inset = col >= 10 && col <= 21 && row >= 5 && row <= 12
      const warmPatch =
        inset ||
        (col >= 2 && col <= 10 && row >= 2 && row <= 9) ||
        (col >= 21 && col <= 29 && row >= 9 && row <= 16)
      layers.ground[i] = warmPatch ? warm : floor
      const edge = row === 0 || col === 0 || col === INTERIOR_COLS - 1 || row === INTERIOR_ROWS - 1
      if (!edge) continue
      if (row === INTERIOR_ROWS - 1 && col === 16) {
        layers.decor[i] = G.interiors(8)
        continue
      }
      layers.above[i] = wallTop
      layers.decor[i] = wallBase
      layers.collision[i] = COLLISION_GID
    }
  }
  for (let col = 12; col <= 19; col++) {
    layers.decor[9 * INTERIOR_COLS + col] = G.interiors(col === 12 || col === 19 ? 11 : 10)
  }
  // Bar, tables, and stores use whole prop stamps rather than repeated wall fills.
  for (const col of [12, 13, 14, 15, 17, 18]) {
    setInterior(layers, "decor", col, 4, G.props(1))
    setInterior(layers, "collision", col, 4, COLLISION_GID)
  }
  setInterior(layers, "decor", 19, 4, G.props(0))
  setInterior(layers, "collision", 19, 4, COLLISION_GID)
  setInterior(layers, "decor", 8, 8, G.props(0))
  setInterior(layers, "decor", 9, 8, G.props(1))
  setInterior(layers, "collision", 8, 8, COLLISION_GID)
  setInterior(layers, "collision", 9, 8, COLLISION_GID)
  setInterior(layers, "decor", 22, 11, G.props(28))
  setInterior(layers, "decor", 23, 11, G.props(29))
  setInterior(layers, "collision", 22, 11, COLLISION_GID)
  setInterior(layers, "collision", 23, 11, COLLISION_GID)
  setInterior(layers, "decor", 5, 13, G.interiors(9))
  setInterior(layers, "above", 4, 2, G.props(2))
  setInterior(layers, "decor", 4, 3, G.props(3))
  setInterior(layers, "collision", 4, 3, COLLISION_GID)
  setInterior(layers, "above", 27, 2, G.props(2))
  setInterior(layers, "decor", 27, 3, G.props(3))
  setInterior(layers, "collision", 27, 3, COLLISION_GID)
  setInterior(layers, "decor", 25, 5, G.buildings(stone ? 29 : 21))
  setInterior(layers, "collision", 25, 5, COLLISION_GID)
}

export function generateInteriorMap(mapId: "lantern_lark" | "tarnished_flagon"): GeneratedRegionMap {
  const layers = blankInterior()
  paintInteriorShell(layers, mapId === "tarnished_flagon")
  if (mapId === "tarnished_flagon") {
    setInterior(layers, "decor", 6, 9, G.props(29))
    setInterior(layers, "collision", 6, 9, COLLISION_GID)
    setInterior(layers, "decor", 26, 10, G.props(28))
    setInterior(layers, "collision", 26, 10, COLLISION_GID)
    setInterior(layers, "decor", 21, 12, G.props(22))
  }
  const objects: MapObject[] = []
  let id = 1
  const add = (kind: string, name: string, tileX: number, tileY: number, properties: MapProp[]) => {
    objects.push(mapObject(id++, kind, name, tileX, tileY, properties))
    if (kind !== "light" && kind !== "ambient") clearCollision(layers, INTERIOR_COLS, tileX, tileY)
  }
  const exitMap = mapId === "lantern_lark" ? "harbor_estuary" : "rivervale"
  const exitSpawn = mapId === "lantern_lark" ? "from-lantern-lark" : "from-flagon"
  add("spawn", "entry", 16, 14, [prop("id", "entry")])
  add("door", "exit", 16, 16, [
    prop("target_map", exitMap),
    prop("target_spawn", exitSpawn),
    prop("locked", false),
    prop("label", mapId === "lantern_lark" ? "Harbor Docks" : "Lantern Bridge"),
    prop("hotspot_id", mapId === "lantern_lark" ? "hs-exit-harbor-docks" : "hs-exit-lantern-bridge"),
    prop("location_id", mapId === "lantern_lark" ? "loc-lantern-lark" : "loc-tarnished-flagon"),
    prop("target_location_id", mapId === "lantern_lark" ? "loc-harbor-docks" : "loc-lantern-bridge"),
  ])
  if (mapId === "lantern_lark") {
    add("npc", "miri-lark", 16, 7, [
      prop("npc_id", "miri-lark"),
      prop("sprite", "npc-marker"),
      prop("behavior", "idle"),
      prop("radius_tiles", 0),
      prop("path", ""),
    ])
    add("quest_giver", "miri-quest", 16, 7, [
      prop("npc_id", "miri-lark"),
      prop("quest_id", "q-harbor-miri-signed-yesterday"),
    ])
    add("npc", "cael-maren", 22, 10, [
      prop("npc_id", "cael-maren"),
      prop("sprite", "npc-marker"),
      prop("behavior", "wander"),
      prop("radius_tiles", 2),
      prop("path", ""),
    ])
    add("quest_giver", "cael-quest", 22, 10, [
      prop("npc_id", "cael-maren"),
      prop("quest_id", "q-harbor-cael-garden-door"),
    ])
    add("hotspot", "hs-guest-book", 13, 7, [
      prop("hotspot_id", "hs-guest-book"),
      prop("location_id", "loc-lantern-lark"),
      prop("label", "Guest book"),
    ])
    add("hotspot", "hs-hearth", 24, 7, [
      prop("hotspot_id", "hs-hearth"),
      prop("location_id", "loc-lantern-lark"),
      prop("label", "Hearth"),
    ])
    add("chest", "hs-cellar-crates", 6, 12, [prop("loot_id", "i-honey-cakes"), prop("once", true)])
    add("hotspot", "hs-cellar-crates", 6, 12, [
      prop("hotspot_id", "hs-cellar-crates"),
      prop("location_id", "loc-lantern-lark"),
      prop("label", "Cellar crates"),
    ])
    add("hotspot", "hs-npc-miri-lark", 16, 7, [
      prop("hotspot_id", "hs-npc-miri-lark"),
      prop("location_id", "loc-lantern-lark"),
      prop("label", "Miri Lark"),
    ])
    add("hotspot", "hs-npc-cael-maren", 22, 10, [
      prop("hotspot_id", "hs-npc-cael-maren"),
      prop("location_id", "loc-lantern-lark"),
      prop("label", "Cael Maren"),
    ])
    add("sign", "house-rules", 10, 6, [prop("text", "Rooms upstairs. The guest book stays on the bar.")])
    add("light", "hearth-light", 24, 6, [prop("kind", "torch")])
    add("light", "lamp-west", 4, 3, [prop("kind", "lamp")])
    add("light", "window-east", 25, 5, [prop("kind", "window")])
    add("ambient", "tavern-room", 16, 9, [prop("sound", "tavern-room"), prop("radius_tiles", 7)])
  } else {
    add("npc", "gran-hesk", 16, 6, [
      prop("npc_id", "gran-hesk"),
      prop("sprite", "npc-gran-hesk"),
      prop("behavior", "idle"),
      prop("radius_tiles", 0),
      prop("path", ""),
    ])
    add("quest_giver", "gran-quest", 16, 6, [
      prop("npc_id", "gran-hesk"),
      prop("quest_id", "q-rv-gran-orchard-tithe"),
    ])
    add("npc", "kael-thornmantle", 10, 10, [
      prop("npc_id", "kael-thornmantle"),
      prop("sprite", "npc-marker"),
      prop("behavior", "patrol"),
      prop("radius_tiles", 0),
      prop("path", "10,10;14,10;14,12"),
    ])
    add("quest_giver", "kael-quest", 10, 10, [
      prop("npc_id", "kael-thornmantle"),
      prop("quest_id", "q-rv-kael-debt"),
    ])
    add("npc", "miri-lark", 22, 10, [
      prop("npc_id", "miri-lark"),
      prop("sprite", "npc-marker"),
      prop("behavior", "wander"),
      prop("radius_tiles", 2),
      prop("path", ""),
    ])
    add("hotspot", "hs-flagon-bar", 16, 6, [
      prop("hotspot_id", "hs-flagon-bar"),
      prop("location_id", "loc-tarnished-flagon"),
      prop("label", "Gran's bar"),
    ])
    add("hotspot", "hs-barrel-bungs", 7, 10, [
      prop("hotspot_id", "hs-barrel-bungs"),
      prop("location_id", "loc-tarnished-flagon"),
      prop("label", "Cider barrels"),
    ])
    add("hotspot", "hs-old-press", 24, 11, [
      prop("hotspot_id", "hs-old-press"),
      prop("location_id", "loc-tarnished-flagon"),
      prop("label", "Old cider press"),
    ])
    add("hotspot", "hs-npc-gran-hesk", 16, 6, [
      prop("hotspot_id", "hs-npc-gran-hesk"),
      prop("location_id", "loc-tarnished-flagon"),
      prop("label", "Gran Hesk"),
    ])
    add("hotspot", "hs-npc-kael-thornmantle", 10, 10, [
      prop("hotspot_id", "hs-npc-kael-thornmantle"),
      prop("location_id", "loc-tarnished-flagon"),
      prop("label", "Kael Thornmantle"),
    ])
    add("hotspot", "hs-npc-miri-lark", 22, 10, [
      prop("hotspot_id", "hs-npc-miri-lark"),
      prop("location_id", "loc-tarnished-flagon"),
      prop("label", "Miri Lark"),
    ])
    add("chest", "hs-barrel-bungs", 7, 11, [prop("loot_id", "i-rv-cider-note"), prop("once", true)])
    add("sign", "cider-board", 20, 6, [prop("text", "Cider by the cup. The cellar stair stays shut after dusk.")])
    add("light", "flagon-hearth", 8, 6, [prop("kind", "torch")])
    add("light", "flagon-lamp", 27, 3, [prop("kind", "lamp")])
    add("light", "flagon-window", 25, 5, [prop("kind", "window")])
    add("ambient", "flagon-room", 16, 9, [prop("sound", "tavern-room"), prop("radius_tiles", 7)])
  }
  return {
    regionId: mapId,
    map: assembleContractMap(
      INTERIOR_COLS,
      INTERIOR_ROWS,
      layers,
      objects,
      loadEmbeddedTilesetsFromSample(),
    ),
  }
}

function convertSampleMap(): GeneratedRegionMap {
  const samplePath = join(process.cwd(), "public/world/maps/harbor-street-sample.tmj")
  const sample = JSON.parse(readFileSync(samplePath, "utf8")) as {
    width: number
    height: number
    tilesets: TilesetLike[]
    layers: Array<{ name: string; data?: number[] }>
  }
  const width = sample.width
  const height = sample.height
  const size = width * height
  const blank = () => Array.from({ length: size }, () => 0)
  const alreadySplit = sample.layers.some((layer) => layer.name === "collision")
  const painted: Layers = {
    ground: blank(),
    water_and_edges: blank(),
    buildings: blank(),
    decals: blank(),
    props: blank(),
    shadows_and_decals: blank(),
  }
  if (alreadySplit) {
    const byName = new Map(sample.layers.map((layer) => [layer.name, layer.data ?? blank()]))
    const contract: ContractLayers = {
      ground: byName.get("ground") ?? blank(),
      decor: byName.get("decor") ?? blank(),
      collision: byName.get("collision") ?? blank(),
      above: byName.get("above") ?? blank(),
    }
    const objects = [
      mapObject(1, "spawn", "default", 4, 8, [prop("id", "default")]),
      mapObject(2, "travel", "east-edge", width - 2, 8, [
        prop("target_map", "harbor_estuary"),
        prop("target_spawn", "default"),
        prop("label", "Harbor docks"),
      ]),
    ]
    clearCollision(contract, width, 4, 8)
    clearCollision(contract, width, width - 2, 8)
    return {
      regionId: "harbor-street-sample",
      map: assembleContractMap(width, height, contract, objects, sample.tilesets),
    }
  }
  for (const layer of sample.layers) {
    if (!layer.data) continue
    if (layer.name === "ground") painted.ground = layer.data
    if (layer.name === "water_and_edges") painted.water_and_edges = layer.data
    if (layer.name === "buildings") painted.buildings = layer.data
    if (layer.name === "props") painted.props = layer.data
    if (layer.name === "decals") painted.decals = layer.data
    if (layer.name === "shadows_and_decals") painted.shadows_and_decals = layer.data
    if (layer.name === "roof_and_light_overlays" || layer.name === "above") {
      for (let i = 0; i < size; i++) {
        if (layer.data[i]) painted.buildings[i] = layer.data[i]!
      }
    }
  }
  const tilesets = sample.tilesets.map((ts) => {
    const copy = { ...(ts as Record<string, unknown>) }
    if (typeof copy.image === "string" && !String(copy.image).startsWith("/")) {
      copy.image = String(copy.image).replace(/^\.\.\/tilesets\//, "/world/tilesets/")
    }
    return copy
  })
  const contract = splitPaintedLayers(painted, tilesets, width, height)
  const objects = [
    mapObject(1, "spawn", "default", 4, 8, [prop("id", "default")]),
    mapObject(2, "travel", "east-edge", width - 2, 8, [
      prop("target_map", "harbor_estuary"),
      prop("target_spawn", "default"),
      prop("label", "Harbor docks"),
    ]),
  ]
  clearCollision(contract, width, 4, 8)
  clearCollision(contract, width, width - 2, 8)
  return {
    regionId: "harbor-street-sample",
    map: assembleContractMap(width, height, contract, objects, tilesets),
  }
}

export function detectDominantGroundFill(
  map: { layers: Array<{ name: string; data?: number[] }> },
  limit = 0.6,
): string[] {
  const ground = map.layers.find((layer) => layer.name === "ground")?.data ?? []
  if (ground.length === 0) return ["ground_missing"]
  const counts = new Map<number, number>()
  for (const gid of ground) counts.set(gid, (counts.get(gid) ?? 0) + 1)
  let topGid = 0
  let topCount = 0
  for (const [gid, count] of counts) {
    if (count > topCount) {
      topGid = gid
      topCount = count
    }
  }
  if (topCount / ground.length > limit) return [`ground_fill_dominant:${topGid}:${topCount}/${ground.length}`]
  return []
}

export function detectMissingCollision(map: {
  width?: number
  height?: number
  layers: Array<{ name: string; data?: number[]; opacity?: number }>
}): string[] {
  const collision = map.layers.find((layer) => layer.name === "collision")
  const width = map.width ?? REGION_COLS
  const height = map.height ?? REGION_ROWS
  if (!collision?.data) return ["collision_missing"]
  if (collision.data.length !== width * height) return ["collision_size"]
  if (!collision.data.some((gid) => gid !== 0)) return ["collision_empty"]
  return []
}

export function detectEmptyGround(map: {
  width?: number
  height?: number
  layers: Array<{ name: string; data?: number[] }>
}): string[] {
  const ground = map.layers.find((layer) => layer.name === "ground")?.data ?? []
  const width = map.width ?? REGION_COLS
  const height = map.height ?? REGION_ROWS
  const errors: string[] = []
  if (ground.length !== width * height) errors.push("ground_size")
  for (let i = 0; i < ground.length; i++) {
    if (!ground[i]) errors.push(`ground_empty:${i % width},${Math.floor(i / width)}`)
  }
  for (let row = 0; row < height; row++) {
    let filled = 0
    for (let col = 0; col < width; col++) if (ground[row * width + col]) filled++
    if (filled === 0) errors.push(`ground_black_band:${row}`)
  }
  return errors.slice(0, 12)
}

export function detectRivervaleRiver(map: {
  width?: number
  height?: number
  layers: Array<{ name: string; data?: number[] }>
}): string[] {
  const ground = map.layers.find((layer) => layer.name === "ground")?.data ?? []
  const width = map.width ?? REGION_COLS
  const height = map.height ?? REGION_ROWS
  let water = 0
  let rows = 0
  for (let row = 0; row < height; row++) {
    let rowWater = 0
    for (let col = 0; col < width; col++) {
      const gid = ground[row * width + col] ?? 0
      if (gid >= 41 && gid <= 60) {
        water++
        rowWater++
      }
    }
    if (rowWater > 0) rows++
  }
  if (water < 200 || rows < Math.floor(height * 0.7)) return [`rivervale_river_short:${water}:${rows}`]
  return []
}

export function detectIdenticalRegionMaps(
  harbor: { layers: Array<{ name: string; data?: number[] }> },
  rivervale: { layers: Array<{ name: string; data?: number[] }> },
): string[] {
  const stamp = (map: { layers: Array<{ name: string; data?: number[] }> }) =>
    ["ground", "decor", "above"]
      .map((name) => (map.layers.find((layer) => layer.name === name)?.data ?? []).join(","))
      .join("|")
  return stamp(harbor) === stamp(rivervale) ? ["identical_region_maps"] : []
}

export function detectStripePattern(map: {
  width?: number
  height?: number
  layers: Array<{ name: string; data?: number[] }>
}): string[] {
  const ground = map.layers.find((l) => l.name === "ground")
  if (!ground?.data) return []
  const width = map.width ?? REGION_COLS
  const height = map.height ?? REGION_ROWS
  const errors: string[] = []
  for (let col = 0; col < width; col++) {
    let run = 1
    for (let row = 1; row < height; row++) {
      const prev = ground.data[(row - 1) * width + col] ?? 0
      const cur = ground.data[row * width + col] ?? 0
      if (cur && cur === prev && isWaterGid(cur)) run++
      else run = 1
      if (run === 12) {
        const left = col > 0 ? ground.data[row * width + col - 1] ?? 0 : 0
        const right = col < width - 1 ? ground.data[row * width + col + 1] ?? 0 : 0
        if (!isWaterGid(left) && !isWaterGid(right)) errors.push(`water_stripe:${col},${row}`)
      }
    }
  }
  return errors
}
