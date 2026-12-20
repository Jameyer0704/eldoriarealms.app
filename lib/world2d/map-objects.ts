import harborEstuaryMap from "@/public/world/maps/harbor_estuary.tmj"
import rivervaleMap from "@/public/world/maps/rivervale.tmj"
import type { CollisionGrid, World2dSliceRegionId, WorldRegionSpawn } from "@/lib/world2d/types"

const TILE = 64

export type MapObjectKind = "npc" | "door" | "warp"

export type MapObjectPosition = {
  name: string
  kind: MapObjectKind
  tileX: number
  tileY: number
  standTileX: number
  standTileY: number
  npcId?: string
  toRegionId?: string
}

type TiledProp = { name: string; value: string | number | boolean }
type TiledObject = {
  name: string
  type?: string
  class?: string
  x: number
  y: number
  properties?: TiledProp[]
}
type TiledMap = {
  width: number
  height: number
  tilewidth?: number
  layers: Array<{
    name: string
    data?: number[]
    objects?: TiledObject[]
  }>
}

const REGION_MAPS: Record<World2dSliceRegionId, TiledMap> = {
  harbor_estuary: harborEstuaryMap as TiledMap,
  rivervale: rivervaleMap as TiledMap,
}

function prop(object: TiledObject, name: string): string | number | boolean | undefined {
  return object.properties?.find((entry) => entry.name === name)?.value
}

function objectKind(object: TiledObject): string {
  return object.type || object.class || ""
}

/** Tiled object y is the bottom edge. Art tiles are 64px. */
export function tiledObjectTile(x: number, y: number, tileSize = TILE): { tileX: number; tileY: number } {
  return {
    tileX: Math.floor(x / tileSize),
    tileY: Math.floor((y - 1) / tileSize),
  }
}

export function regionTiledMap(regionId: World2dSliceRegionId): TiledMap {
  return REGION_MAPS[regionId]
}

export function collisionGridFromTiledMap(map: TiledMap): CollisionGrid {
  const collision = map.layers.find((layer) => layer.name === "collision")?.data
  if (!collision || collision.length !== map.width * map.height) {
    throw new Error("world2d_collision_layer_missing")
  }
  const walkable = Array.from({ length: map.height }, (_, row) =>
    Array.from({ length: map.width }, (_, col) => collision[row * map.width + col] === 0),
  )
  return { cols: map.width, rows: map.height, walkable }
}

export function spawnsFromTiledMap(map: TiledMap): Record<string, WorldRegionSpawn> {
  const spawns: Record<string, WorldRegionSpawn> = {}
  const objects = map.layers.find((layer) => layer.name === "objects")?.objects ?? []
  for (const object of objects) {
    if (objectKind(object) !== "spawn") continue
    const key = String(prop(object, "spawnKey") ?? object.name)
    spawns[key] = tiledObjectTile(object.x, object.y, map.tilewidth ?? TILE)
  }
  return spawns
}

function standTile(
  collision: CollisionGrid,
  tileX: number,
  tileY: number,
): { standTileX: number; standTileY: number } {
  if (collision.walkable[tileY]?.[tileX]) return { standTileX: tileX, standTileY: tileY }
  for (const [dx, dy] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ] as const) {
    const nextX = tileX + dx
    const nextY = tileY + dy
    if (collision.walkable[nextY]?.[nextX]) return { standTileX: nextX, standTileY: nextY }
  }
  return { standTileX: tileX, standTileY: tileY }
}

function positionsOfKind(map: TiledMap, kind: MapObjectKind): MapObjectPosition[] {
  const collision = collisionGridFromTiledMap(map)
  const objects = map.layers.find((layer) => layer.name === "objects")?.objects ?? []
  const positions: MapObjectPosition[] = []
  for (const object of objects) {
    if (objectKind(object) !== kind) continue
    const { tileX, tileY } = tiledObjectTile(object.x, object.y, map.tilewidth ?? TILE)
    const stand = standTile(collision, tileX, tileY)
    const npcId = prop(object, "npcId")
    const toRegionId = prop(object, "toRegionId")
    positions.push({
      name: object.name,
      kind,
      tileX,
      tileY,
      ...stand,
      ...(typeof npcId === "string" ? { npcId } : {}),
      ...(typeof toRegionId === "string" ? { toRegionId } : {}),
    })
  }
  return positions
}

/** NPC, door, and warp tiles from the shipped region map, keyed by object name. */
export function mapObjectPositions(regionId: World2dSliceRegionId): {
  npcs: MapObjectPosition[]
  doors: MapObjectPosition[]
  warps: MapObjectPosition[]
} {
  const map = regionTiledMap(regionId)
  return {
    npcs: positionsOfKind(map, "npc"),
    doors: positionsOfKind(map, "door"),
    warps: positionsOfKind(map, "warp"),
  }
}
