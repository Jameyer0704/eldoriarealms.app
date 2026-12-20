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
 * Props v1.3 appends ids 32–47, so the props sheet is 48 tiles (gids 101–148).
 * Interiors and decals shift after that range; Rivervale append sheets follow.
 * Terrain, water, buildings, and props 0–31 keep their previous gids.
 */
const G = {
  terrain: (id: number) => id + 1,
  water: (id: number) => 41 + id,
  buildings: (id: number) => 61 + id,
  props: (id: number) => 101 + id,
  decals: (id: number) => 161 + id,
  terrainRv: (id: number) => 193 + id,
  buildingsRv1: (id: number) => 201 + id,
  buildingsRv2: (id: number) => 233 + id,
} as const

const TILESET_PACK: Array<{ file: string; firstgid: number }> = [
  { file: "terrain", firstgid: 1 },
  { file: "water", firstgid: 41 },
  { file: "buildings", firstgid: 61 },
  { file: "props", firstgid: 101 },
  { file: "interiors", firstgid: 149 },
  { file: "decals", firstgid: 161 },
  { file: "terrain-rivervale-append", firstgid: 193 },
  { file: "buildings-rivervale-append-1", firstgid: 201 },
  { file: "buildings-rivervale-append-2", firstgid: 233 },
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
    const tsjPath = join(process.cwd(), "public/world/tilesets/v1.3/rivervale-harbor", `${file}.tsj`)
    const tileset = JSON.parse(readFileSync(tsjPath, "utf8")) as Record<string, unknown>
    tileset.firstgid = firstgid
    tileset.image = `/world/tilesets/v1.3/rivervale-harbor/${file}.png`
    delete tileset.source
    return tileset
  })
}

function fillGround(layers: Layers, gid: number) {
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      setTile(layers, "ground", col, row, gid)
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
      if (ground === GRASS) {
        setTile(layers, "decals", col, row, G.decals(hash2(col, row) % 2 === 0 ? 9 : 8))
      } else if (ground === SAND) {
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

function paintWater(layers: Layers, water: boolean[][], quayRows: Set<number>) {
  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (!water[row]?.[col]) continue
      const landN = row === 0 || !water[row - 1]?.[col]
      const landS = row === REGION_ROWS - 1 || !water[row + 1]?.[col]
      const landE = col === REGION_COLS - 1 || !water[row]?.[col + 1]
      const landW = col === 0 || !water[row]?.[col - 1]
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

  stampStoneHouse(layers, 26, 15)
  stampTimberHouse(layers, 34, 15, true)
  stampStoneHouse(layers, 44, 15)
  stampTimberHouse(layers, 52, 15, false)
  stampStoneHouse(layers, 62, 15)
  stampTimberHouse(layers, 70, 15, true)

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

  // Orchard lane and dawn meadow as single fills, not alternating tiles.
  for (let row = 40; row <= 46; row++) {
    for (let col = 8; col <= 16; col++) {
      if (water[row]?.[col]) continue
      setTile(layers, "ground", col, row, G.terrainRv(6))
    }
  }
  for (let row = 4; row <= 8; row++) {
    for (let col = 80; col <= 90; col++) {
      setTile(layers, "ground", col, row, G.terrainRv(7))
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
  const rail = G.props(33)
  const lantern = G.props(34)
  for (let col = 20; col <= 27; col++) {
    setTile(layers, "props", col, 28, rail)
  }
  for (let col = 68; col <= 75; col++) {
    setTile(layers, "props", col, 28, rail)
  }
  setTile(layers, "props", 19, 28, G.props(32))
  setTile(layers, "props", 28, 28, G.props(32))
  setTile(layers, "props", 67, 28, G.props(32))
  setTile(layers, "props", 76, 28, G.props(32))
  setTile(layers, "props", 19, 29, lantern)
  setTile(layers, "props", 28, 29, lantern)
  setTile(layers, "props", 67, 29, lantern)
  setTile(layers, "props", 76, 29, lantern)

  // Hotspot props sit on stand tiles, which are walkable, so they are placed after the clear pass.
  setTile(layers, "props", 37, 26, G.props(35))
  setTile(layers, "props", 39, 26, G.props(43))
  setTile(layers, "props", 40, 26, G.props(44))
  setTile(layers, "props", 48, 26, G.props(33))
  setTile(layers, "props", 56, 31, G.props(36))
  setTile(layers, "props", 42, 32, G.props(39))

  setTile(layers, "props", 22, 24, G.props(40))
  setTile(layers, "props", 23, 24, G.props(41))
  setTile(layers, "props", 76, 36, G.props(45))
  setTile(layers, "props", 77, 36, G.props(46))
  setTile(layers, "props", 36, 34, G.props(37))

  for (let row = 0; row < REGION_ROWS; row++) {
    for (let col = 0; col < REGION_COLS; col++) {
      if (water[row]?.[col]) continue
      if (getTile(layers, "ground", col, row) !== G.terrainRv(4)) continue
      if (getTile(layers, "props", col, row) || getTile(layers, "buildings", col, row)) continue
      if (hash2(col, row) >= 12) continue
      setTile(layers, "props", col, row, G.props(47))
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
  const walkable = buildCollisionForRegion(regionJson, sceneMap).walkable
  const layers = emptyLayers()
  const hub = regionJson.chunks[0]
  const scene = hub ? sceneMap.get(hub.locationId) : undefined
  if (!scene) throw new Error(`world2d_missing_scene:${regionId}`)

  if (regionId === "harbor_estuary") paintHarbor(layers, walkable, scene)
  else paintRivervale(layers, walkable, scene)

  const tilesets = loadEmbeddedTilesetsFromSample()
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
      layers: [
        layerToTiled("ground", 1, layers.ground),
        layerToTiled("water_and_edges", 2, layers.water_and_edges),
        layerToTiled("buildings", 3, layers.buildings),
        layerToTiled("shadows_and_decals", 4, layers.shadows_and_decals),
        layerToTiled("props", 5, layers.props),
        layerToTiled("decals", 6, layers.decals),
      ],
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
  map: { layers: Array<{ name: string; data: number[] }> },
): string[] {
  const ground = map.layers.find((l) => l.name === "ground")
  if (!ground) return []
  const errors: string[] = []
  const data = ground.data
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
  return errors
}

export function detectAdjacentBuildingStamps(
  map: { layers: Array<{ name: string; data: number[] }> },
): string[] {
  const buildings = map.layers.find((l) => l.name === "buildings")
  if (!buildings) return []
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
  map: { layers: Array<{ name: string; data: number[] }> },
): string[] {
  const props = map.layers.find((l) => l.name === "props")
  if (!props) return []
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
      const gid = props.data[idx(col, row)] ?? 0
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
      if (gid > maxGid || !gidToSet.has(gid)) errors.push(`orphan_gid:${layer.name}:${gid}`)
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
