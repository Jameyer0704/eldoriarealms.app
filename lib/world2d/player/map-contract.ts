import { ART_SPRITE_SCALE, LOGICAL_TILE_PX } from "@/lib/world2d/constants"
import type { CollisionGrid } from "@/lib/world2d/types"
import { collisionGridFromTiledLayer, type TiledLayerLike } from "@/lib/world2d/player/collision"
import { parseMapObjects, type ParsedMapObjects, type TiledMapObject } from "@/lib/world2d/player/transitions"

export const CONTRACT_TILE_LAYERS = ["ground", "decor", "collision", "above"] as const
export const LEGACY_UNDER_LAYERS = [
  "water_and_edges",
  "shadows_and_decals",
  "decals",
  "buildings",
  "props",
] as const
export const LEGACY_ABOVE_LAYERS = ["roof_and_light_overlays", "above-player"] as const
export const HIDDEN_TILE_LAYERS = ["collision"] as const

export type TiledMapJson = {
  width: number
  height: number
  tilewidth: number
  tileheight: number
  tilesets: Array<{
    name: string
    image?: string
    firstgid?: number
    tilewidth?: number
    tileheight?: number
    tilecount?: number
    columns?: number
    margin?: number
    spacing?: number
    tiles?: Array<{
      id: number
      animation?: Array<{ tileid: number; duration: number }>
    }>
  }>
  layers: Array<
    TiledLayerLike & {
      name: string
      type: string
      objects?: TiledMapObject[]
      visible?: boolean
      opacity?: number
    }
  >
}

export type LoadedMapContract = {
  json: TiledMapJson
  cols: number
  rows: number
  tilewidth: number
  layerScale: number
  worldWidth: number
  worldHeight: number
  hasContractCollision: boolean
  collision: CollisionGrid | null
  objects: ParsedMapObjects
  visualLayers: Array<{ name: string; band: "ground" | "decor" | "above" }>
}

export function layerScaleForTilewidth(tilewidth: number): number {
  if (tilewidth === LOGICAL_TILE_PX) return 1
  if (tilewidth === 64) return ART_SPRITE_SCALE
  return LOGICAL_TILE_PX / tilewidth
}

export function findLayer(map: TiledMapJson, name: string) {
  return map.layers.find((layer) => layer.name === name)
}

export function visualBandForLayer(name: string): "ground" | "decor" | "above" {
  if (name === "ground") return "ground"
  if (
    name === "above" ||
    name === "above-player" ||
    name.startsWith("above") ||
    (LEGACY_ABOVE_LAYERS as readonly string[]).includes(name)
  ) {
    return "above"
  }
  return "decor"
}

export function readMapContract(json: TiledMapJson): LoadedMapContract {
  const cols = json.width
  const rows = json.height
  const tilewidth = json.tilewidth || 64
  const layerScale = layerScaleForTilewidth(tilewidth)
  const collisionLayer = findLayer(json, "collision")
  const collision = collisionGridFromTiledLayer(collisionLayer)
  const objectLayer =
    json.layers.find((layer) => layer.type === "objectgroup" && layer.name === "objects") ??
    json.layers.find((layer) => layer.type === "objectgroup")
  const visualLayers: LoadedMapContract["visualLayers"] = []

  for (const layer of json.layers) {
    if (layer.type !== "tilelayer") continue
    if ((HIDDEN_TILE_LAYERS as readonly string[]).includes(layer.name)) continue
    if (layer.visible === false) continue
    visualLayers.push({ name: layer.name, band: visualBandForLayer(layer.name) })
  }

  return {
    json,
    cols,
    rows,
    tilewidth,
    layerScale,
    worldWidth: cols * LOGICAL_TILE_PX,
    worldHeight: rows * LOGICAL_TILE_PX,
    hasContractCollision: Boolean(collision),
    collision,
    objects: parseMapObjects(objectLayer?.objects, {
      tilewidth,
      scale: layerScale,
      ...(collision ? { collision } : {}),
    }),
    visualLayers,
  }
}

export function fallbackCollisionFromLegacyLayers(json: TiledMapJson): CollisionGrid {
  const cols = json.width
  const rows = json.height
  const blockedNames = new Set(["water_and_edges", "buildings", "props"])
  const walkable = Array.from({ length: rows }, () => Array.from({ length: cols }, () => true))
  for (const layer of json.layers) {
    if (layer.type !== "tilelayer" || !layer.data || !blockedNames.has(layer.name)) continue
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const gid = layer.data[row * cols + col] ?? 0
        if (gid !== 0) walkable[row]![col] = false
      }
    }
  }
  return { cols, rows, walkable }
}

function blockedFootprintGrid(json: TiledMapJson, layerNames: readonly string[]): CollisionGrid {
  const cols = json.width
  const rows = json.height
  const names = new Set(layerNames)
  const walkable = Array.from({ length: rows }, () => Array.from({ length: cols }, () => true))
  for (const layer of json.layers) {
    if (layer.type !== "tilelayer" || !layer.data || !names.has(layer.name)) continue
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const gid = layer.data[row * cols + col] ?? 0
        if (gid !== 0) walkable[row]![col] = false
      }
    }
  }
  return { cols, rows, walkable }
}

/**
 * Runtime collision comes from the Tiled collision layer when the map has one.
 * Legacy maps without that layer still union region walkable data with footprints.
 */
export function resolveRuntimeCollision(
  json: TiledMapJson,
  regionCollision: CollisionGrid,
  keepWalkable: Array<{ tileX: number; tileY: number }> = [],
): CollisionGrid {
  const contract = collisionGridFromTiledLayer(findLayer(json, "collision"))
  if (contract) return contract
  let grid = unionCollision(regionCollision, fallbackCollisionFromLegacyLayers(json))
  grid = unionCollision(grid, blockedFootprintGrid(json, ["buildings", "props", "water_and_edges"]))
  if (keepWalkable.length === 0) return grid
  const walkable = grid.walkable.map((row) => [...row])
  for (const tile of keepWalkable) {
    if (tile.tileY < 0 || tile.tileX < 0 || tile.tileY >= grid.rows || tile.tileX >= grid.cols) continue
    if (regionCollision.walkable[tile.tileY]?.[tile.tileX]) walkable[tile.tileY]![tile.tileX] = true
  }
  return { cols: grid.cols, rows: grid.rows, walkable }
}

export function unionCollision(a: CollisionGrid, b: CollisionGrid): CollisionGrid {
  const rows = Math.min(a.rows, b.rows)
  const cols = Math.min(a.cols, b.cols)
  const walkable = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) => Boolean(a.walkable[row]?.[col] && b.walkable[row]?.[col])),
  )
  return { cols, rows, walkable }
}

const TILED_GID_MASK = 0x1fffffff

export type EmbeddedTilesetFrame = {
  tileset: string
  image?: string
  firstgid: number
  frame: number
  x: number
  y: number
  width: number
  height: number
}

/** Map a Tiled GID onto the embedded tileset frame that Phaser must draw. */
export function resolveEmbeddedTilesetFrame(
  map: TiledMapJson,
  gid: number,
): EmbeddedTilesetFrame | null {
  const clean = gid & TILED_GID_MASK
  if (!clean) return null
  const tilesets = [...map.tilesets].sort((a, b) => (a.firstgid ?? 1) - (b.firstgid ?? 1))
  let chosen: (typeof tilesets)[number] | undefined
  for (const tileset of tilesets) {
    if ((tileset.firstgid ?? 1) <= clean) chosen = tileset
  }
  if (!chosen) return null
  const firstgid = chosen.firstgid ?? 1
  const frame = clean - firstgid
  if (frame < 0) return null
  if (typeof chosen.tilecount === "number" && frame >= chosen.tilecount) return null
  const width = chosen.tilewidth ?? map.tilewidth ?? 64
  const height = chosen.tileheight ?? map.tileheight ?? 64
  const columns = Math.max(1, chosen.columns ?? 1)
  const margin = chosen.margin ?? 0
  const spacing = chosen.spacing ?? 0
  const col = frame % columns
  const row = Math.floor(frame / columns)
  return {
    tileset: chosen.name,
    image: chosen.image,
    firstgid,
    frame,
    x: margin + col * (width + spacing),
    y: margin + row * (height + spacing),
    width,
    height,
  }
}

export function tilesetImageUrl(image: string | undefined, tilesetName: string): string {
  if (!image) return `/world/tilesets/v1.1/rivervale-harbor/${tilesetName}.png`
  if (image.startsWith("/")) return image
  if (image.startsWith("http")) return image
  const cleaned = image.replace(/^\.\.\//, "").replace(/^.*tilesets\//, "")
  if (image.includes("tilesets/")) return `/world/tilesets/${cleaned}`
  return `/world/tilesets/v1.1/rivervale-harbor/${image.split("/").pop()}`
}
