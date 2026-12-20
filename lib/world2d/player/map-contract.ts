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
export const LEGACY_ABOVE_LAYERS = ["roof_and_light_overlays"] as const

export type TiledMapJson = {
  width: number
  height: number
  tilewidth: number
  tileheight: number
  tilesets: Array<{
    name: string
    image?: string
    firstgid?: number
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

  if (findLayer(json, "ground")) visualLayers.push({ name: "ground", band: "ground" })
  if (findLayer(json, "decor")) visualLayers.push({ name: "decor", band: "decor" })

  const hasContractVisuals = Boolean(findLayer(json, "decor") || findLayer(json, "above") || collision)
  if (!hasContractVisuals) {
    for (const name of LEGACY_UNDER_LAYERS) {
      if (findLayer(json, name)) visualLayers.push({ name, band: "decor" })
    }
  } else {
    for (const name of LEGACY_UNDER_LAYERS) {
      if (findLayer(json, name) && !visualLayers.some((l) => l.name === name)) {
        visualLayers.push({ name, band: "decor" })
      }
    }
  }

  if (findLayer(json, "above")) visualLayers.push({ name: "above", band: "above" })
  for (const name of LEGACY_ABOVE_LAYERS) {
    if (findLayer(json, name)) visualLayers.push({ name, band: "above" })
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
    objects: parseMapObjects(objectLayer?.objects),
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

export function unionCollision(a: CollisionGrid, b: CollisionGrid): CollisionGrid {
  const rows = Math.min(a.rows, b.rows)
  const cols = Math.min(a.cols, b.cols)
  const walkable = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) => Boolean(a.walkable[row]?.[col] && b.walkable[row]?.[col])),
  )
  return { cols, rows, walkable }
}

export function tilesetImageUrl(image: string | undefined, tilesetName: string): string {
  if (!image) return `/world/tilesets/v1.1/rivervale-harbor/${tilesetName}.png`
  if (image.startsWith("/")) return image
  if (image.startsWith("http")) return image
  const cleaned = image.replace(/^\.\.\//, "").replace(/^.*tilesets\//, "")
  if (image.includes("tilesets/")) return `/world/tilesets/${cleaned}`
  return `/world/tilesets/v1.1/rivervale-harbor/${image.split("/").pop()}`
}
