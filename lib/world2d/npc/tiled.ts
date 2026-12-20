import { LOGICAL_TILE_PX } from "@/lib/world2d/constants"
import type { CollisionGrid } from "@/lib/world2d/types"

export type TiledProperty = {
  name: string
  type?: string
  value: unknown
}

export type TiledObjectLike = {
  id?: number
  name?: string
  type?: string
  class?: string
  x?: number
  y?: number
  width?: number
  height?: number
  point?: boolean
  properties?: TiledProperty[] | Record<string, unknown>
}

export type TilePoint = { x: number; y: number }

export function objectType(obj: TiledObjectLike): string {
  return String(obj.type || obj.class || "").trim().toLowerCase()
}

export function objectProps(obj: TiledObjectLike): Record<string, unknown> {
  const raw = obj.properties
  if (!raw) return {}
  if (Array.isArray(raw)) {
    const out: Record<string, unknown> = {}
    for (const row of raw) {
      if (row && typeof row.name === "string") out[row.name] = row.value
    }
    return out
  }
  return { ...raw }
}

export function propString(props: Record<string, unknown>, key: string, fallback = ""): string {
  const v = props[key]
  if (typeof v === "string") return v
  if (typeof v === "number" || typeof v === "boolean") return String(v)
  return fallback
}

/** First non-empty string among snake_case and maps-v1 camelCase keys. */
export function propStringAny(
  props: Record<string, unknown>,
  keys: readonly string[],
  fallback = "",
): string {
  for (const key of keys) {
    const v = propString(props, key, "")
    if (v) return v
  }
  return fallback
}

export function propNumberAny(
  props: Record<string, unknown>,
  keys: readonly string[],
  fallback: number,
): number {
  for (const key of keys) {
    if (props[key] === undefined) continue
    return propNumber(props, key, fallback)
  }
  return fallback
}

export function propNumber(props: Record<string, unknown>, key: string, fallback: number): number {
  const v = props[key]
  if (typeof v === "number" && Number.isFinite(v)) return v
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v)
  return fallback
}

export function propBool(props: Record<string, unknown>, key: string, fallback = false): boolean {
  const v = props[key]
  if (typeof v === "boolean") return v
  if (typeof v === "number") return v !== 0
  if (typeof v === "string") {
    const s = v.trim().toLowerCase()
    if (s === "true" || s === "1" || s === "yes") return true
    if (s === "false" || s === "0" || s === "no") return false
  }
  return fallback
}

export function asObjectList(objects: unknown): TiledObjectLike[] {
  if (!objects) return []
  if (Array.isArray(objects)) return objects as TiledObjectLike[]
  if (typeof objects === "object") {
    const rec = objects as { objects?: unknown; getChildren?: () => unknown }
    if (Array.isArray(rec.objects)) return rec.objects as TiledObjectLike[]
    if (typeof rec.getChildren === "function") {
      const kids = rec.getChildren()
      if (Array.isArray(kids)) return kids as TiledObjectLike[]
    }
  }
  return []
}

function objectsFromMapLayers(map: unknown): TiledObjectLike[] {
  if (!map || typeof map !== "object") return []
  const rec = map as {
    getObjectLayer?: (name: string) => { objects?: unknown } | null
    layers?: Array<{ name?: string; type?: string; objects?: unknown }>
  }
  if (typeof rec.getObjectLayer === "function") {
    const layer = rec.getObjectLayer("objects")
    const list = asObjectList(layer)
    if (list.length) return list
  }
  if (!Array.isArray(rec.layers)) return []
  const named = rec.layers.find(
    (layer) => layer.name === "objects" && (layer.type === "objectgroup" || Array.isArray(layer.objects)),
  )
  if (named) return asObjectList(named)
  const any = rec.layers.find((layer) => layer.type === "objectgroup" || Array.isArray(layer.objects))
  return any ? asObjectList(any) : []
}

/** Object list from the `objects` argument, or from a maps-v1 `.tmj` `objects` layer. */
export function resolveTiledObjects(map: unknown, objects: unknown): TiledObjectLike[] {
  const direct = asObjectList(objects)
  if (direct.length) return direct
  const fromArg = objectsFromMapLayers(objects)
  if (fromArg.length) return fromArg
  return objectsFromMapLayers(map)
}

export function mapTileWidth(map: unknown): number {
  if (map && typeof map === "object") {
    const rec = map as { tileWidth?: number; tilewidth?: number }
    if (typeof rec.tileWidth === "number" && rec.tileWidth > 0) return rec.tileWidth
    if (typeof rec.tilewidth === "number" && rec.tilewidth > 0) return rec.tilewidth
  }
  return LOGICAL_TILE_PX
}

export function mapSizeTiles(map: unknown): { cols: number; rows: number } {
  if (map && typeof map === "object") {
    const rec = map as { width?: number; height?: number }
    return {
      cols: typeof rec.width === "number" && rec.width > 0 ? rec.width : 96,
      rows: typeof rec.height === "number" && rec.height > 0 ? rec.height : 54,
    }
  }
  return { cols: 96, rows: 54 }
}

/** Convert Tiled pixel coords into the 32px logical world. */
export function tiledToLogical(map: unknown, x: number, y: number): TilePoint {
  const scale = LOGICAL_TILE_PX / mapTileWidth(map)
  return { x: x * scale, y: y * scale }
}

export function objectFeetLogical(map: unknown, obj: TiledObjectLike): TilePoint {
  const x = obj.x ?? 0
  const y = obj.y ?? 0
  const h = obj.height ?? 0
  // Tiled rectangles use top-left; tile objects store y as the bottom.
  const feetY = obj.point || h === 0 ? y : y + h
  const feetX = (obj.width ?? 0) > 0 && !obj.point ? x + (obj.width ?? 0) / 2 : x
  return tiledToLogical(map, feetX, feetY)
}

export function parsePathTiles(path: string, map: unknown): TilePoint[] {
  if (!path.trim()) return []
  const tileW = mapTileWidth(map)
  return path
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [xs, ys] = part.split(",")
      const x = Number(xs)
      const y = Number(ys)
      if (!Number.isFinite(x) || !Number.isFinite(y)) return null
      // Values larger than the map in tiles are treated as Tiled pixels.
      const looksLikePixels = x > 200 || y > 200 || (tileW !== LOGICAL_TILE_PX && x >= tileW)
      if (looksLikePixels) {
        const logical = tiledToLogical(map, x, y)
        return {
          x: logical.x / LOGICAL_TILE_PX,
          y: logical.y / LOGICAL_TILE_PX,
        }
      }
      return { x, y }
    })
    .filter((p): p is TilePoint => p !== null)
}

function gidAt(data: unknown, cols: number, col: number, row: number): number {
  if (!Array.isArray(data)) return 0
  const first = data[0]
  if (Array.isArray(first)) {
    const cell = (data as unknown[][])[row]?.[col]
    if (typeof cell === "number") return cell
    if (cell && typeof cell === "object" && "index" in (cell as object)) {
      return Number((cell as { index: number }).index) || 0
    }
    return 0
  }
  const idx = row * cols + col
  const cell = data[idx]
  if (typeof cell === "number") return cell
  if (cell && typeof cell === "object" && "index" in (cell as object)) {
    return Number((cell as { index: number }).index) || 0
  }
  return 0
}

function collisionLayerData(map: unknown): { data: unknown; cols: number; rows: number } | null {
  if (!map || typeof map !== "object") return null
  const rec = map as {
    getLayer?: (name: string) => { data?: unknown; width?: number; height?: number; tilemapLayer?: { layer?: { data?: unknown } } } | null
    layers?: Array<{ name?: string; type?: string; data?: unknown; width?: number; height?: number }>
    width?: number
    height?: number
  }
  if (typeof rec.getLayer === "function") {
    const layer = rec.getLayer("collision")
    if (layer) {
      const data = layer.data ?? layer.tilemapLayer?.layer?.data
      const { cols, rows } = mapSizeTiles(map)
      return { data, cols: layer.width ?? cols, rows: layer.height ?? rows }
    }
  }
  const layers = rec.layers
  if (Array.isArray(layers)) {
    const layer = layers.find((l) => l.name === "collision")
    if (layer?.data) {
      const { cols, rows } = mapSizeTiles(map)
      return { data: layer.data, cols: layer.width ?? cols, rows: layer.height ?? rows }
    }
  }
  return null
}

/** Collision grid from a Tiled/Phaser map. Non-zero gids block. Missing layer = fully walkable. */
export function collisionGridFromMap(map: unknown): CollisionGrid {
  const { cols, rows } = mapSizeTiles(map)
  const layer = collisionLayerData(map)
  const walkable: boolean[][] = []
  for (let row = 0; row < rows; row++) {
    walkable[row] = []
    for (let col = 0; col < cols; col++) {
      if (!layer) {
        walkable[row]![col] = true
        continue
      }
      walkable[row]![col] = gidAt(layer.data, layer.cols, col, row) === 0
    }
  }
  return { cols, rows, walkable }
}

export function pixelToTile(x: number, y: number): { col: number; row: number } {
  return {
    col: Math.floor(x / LOGICAL_TILE_PX),
    row: Math.floor((y - 1) / LOGICAL_TILE_PX),
  }
}

export function tileCenter(col: number, row: number): TilePoint {
  return {
    x: col * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2,
    y: row * LOGICAL_TILE_PX + LOGICAL_TILE_PX,
  }
}
