import { tiledGid } from "@/lib/world2d/ambient/objects"

export type TileAnimFrame = {
  gid: number
  durationMs: number
}

export type TileAnimDef = {
  frames: TileAnimFrame[]
}

export type AnimatedCell = {
  layerName: string
  col: number
  row: number
  frames: TileAnimFrame[]
  elapsedMs: number
  frameIndex: number
}

export type ShorePoint = {
  col: number
  row: number
}

type TilesetLike = {
  name?: string
  firstgid?: number
  firstGid?: number
  tilecount?: number
  total?: number
  tiles?: Array<{ id?: number; type?: string; animation?: Array<{ tileid?: number; duration?: number }> }>
  tileData?: Record<string, { type?: string; animation?: Array<{ tileid?: number; duration?: number }> }>
}

type LayerLike = {
  name?: string
  type?: string
  width?: number
  height?: number
  data?: number[] | Array<Array<{ index?: number } | null>>
  layer?: { data?: Array<Array<{ index?: number } | null>>; name?: string }
}

export function collectTilesetAnims(map: unknown): Map<number, TileAnimDef> {
  const anims = new Map<number, TileAnimDef>()
  for (const tileset of listTilesets(map)) {
    const first = tilesetFirstGid(tileset)
    const tiles = tilesetTiles(tileset)
    for (const tile of tiles) {
      if (!tile.animation?.length) continue
      const localId = tile.id ?? 0
      const frames = tile.animation
        .map((frame) => ({
          gid: first + (frame.tileid ?? 0),
          durationMs: Math.max(16, Number(frame.duration ?? 420)),
        }))
        .filter((frame) => frame.gid > 0)
      if (frames.length > 1) anims.set(first + localId, { frames })
    }
  }
  return anims
}

export function collectAnimatedCells(map: unknown): AnimatedCell[] {
  const anims = collectTilesetAnims(map)
  if (!anims.size) return []
  const cells: AnimatedCell[] = []
  for (const layer of listTileLayers(map)) {
    const grid = layerGrid(layer)
    for (let row = 0; row < grid.length; row++) {
      const line = grid[row] ?? []
      for (let col = 0; col < line.length; col++) {
        const gid = tiledGid(line[col] ?? 0)
        const def = anims.get(gid)
        if (!def) continue
        cells.push({
          layerName: layer.name ?? "",
          col,
          row,
          frames: def.frames,
          elapsedMs: 0,
          frameIndex: 0,
        })
      }
    }
  }
  return cells
}

export function advanceAnimatedCell(cell: AnimatedCell, dtMs: number): number | null {
  if (!cell.frames.length) return null
  cell.elapsedMs += dtMs
  let changed = false
  let guard = 0
  while (cell.elapsedMs >= cell.frames[cell.frameIndex]!.durationMs && guard < 8) {
    cell.elapsedMs -= cell.frames[cell.frameIndex]!.durationMs
    cell.frameIndex = (cell.frameIndex + 1) % cell.frames.length
    changed = true
    guard++
  }
  return changed ? cell.frames[cell.frameIndex]!.gid : null
}

export function collectShorePoints(map: unknown): ShorePoint[] {
  const water = waterGidSet(map)
  if (!water.size) return []
  const layers = listTileLayers(map)
  const ground = layers.find((layer) => layer.name === "ground") ?? layers[0]
  const waterLayer = layers.find((layer) => layer.name === "water_and_edges" || layer.name === "water")
  const base = ground ? layerGrid(ground) : []
  const extra = waterLayer ? layerGrid(waterLayer) : []
  const rows = Math.max(base.length, extra.length)
  const cols = Math.max(base[0]?.length ?? 0, extra[0]?.length ?? 0)
  const points: ShorePoint[] = []
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (!isWaterAt(base, extra, water, col, row)) continue
      if (
        !isWaterAt(base, extra, water, col + 1, row) ||
        !isWaterAt(base, extra, water, col - 1, row) ||
        !isWaterAt(base, extra, water, col, row + 1) ||
        !isWaterAt(base, extra, water, col, row - 1)
      ) {
        points.push({ col, row })
      }
    }
  }
  return points
}

function isWaterAt(
  ground: number[][],
  extra: number[][],
  water: Set<number>,
  col: number,
  row: number,
): boolean {
  const a = tiledGid(ground[row]?.[col] ?? 0)
  const b = tiledGid(extra[row]?.[col] ?? 0)
  return water.has(a) || water.has(b)
}

function waterGidSet(map: unknown): Set<number> {
  const set = new Set<number>()
  for (const tileset of listTilesets(map)) {
    const name = String(tileset.name ?? "").toLowerCase()
    const first = tilesetFirstGid(tileset)
    const count = tileset.tilecount ?? tileset.total ?? 0
    const tiles = tilesetTiles(tileset)
    const waterish =
      name.includes("water") ||
      tiles.some((tile) => /water|shore|quay/i.test(String(tile.type ?? "")))
    if (!waterish) continue
    if (count > 0) {
      for (let i = 0; i < count; i++) set.add(first + i)
    } else {
      for (const tile of tiles) set.add(first + (tile.id ?? 0))
    }
  }
  return set
}

function listTilesets(map: unknown): TilesetLike[] {
  if (!map || typeof map !== "object") return []
  const record = map as { tilesets?: TilesetLike[] }
  return Array.isArray(record.tilesets) ? record.tilesets : []
}

function tilesetFirstGid(tileset: TilesetLike): number {
  return tileset.firstgid ?? tileset.firstGid ?? 1
}

function tilesetTiles(tileset: TilesetLike): Array<{
  id?: number
  type?: string
  animation?: Array<{ tileid?: number; duration?: number }>
}> {
  if (Array.isArray(tileset.tiles) && tileset.tiles.length) return tileset.tiles
  if (tileset.tileData) {
    return Object.entries(tileset.tileData).map(([id, data]) => ({
      id: Number(id),
      type: data.type,
      animation: data.animation,
    }))
  }
  return []
}

function listTileLayers(map: unknown): LayerLike[] {
  if (!map || typeof map !== "object") return []
  const record = map as { layers?: LayerLike[] }
  if (!Array.isArray(record.layers)) return []
  return record.layers.filter((layer) => layer && (layer.data || layer.layer?.data) && layer.type !== "objectgroup")
}

function layerGrid(layer: LayerLike): number[][] {
  const width = layer.width ?? layer.layer?.data?.[0]?.length ?? 0
  const raw = layer.data ?? layer.layer?.data
  if (!raw || !width) return []
  if (Array.isArray(raw) && typeof raw[0] === "number") {
    const flat = raw as number[]
    const rows: number[][] = []
    for (let i = 0; i < flat.length; i += width) rows.push(flat.slice(i, i + width))
    return rows
  }
  if (Array.isArray(raw)) {
    return (raw as Array<Array<{ index?: number } | null>>).map((line) =>
      line.map((tile) => (tile && typeof tile.index === "number" ? tile.index : 0)),
    )
  }
  return []
}
