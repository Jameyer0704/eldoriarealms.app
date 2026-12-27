import { tiledObjectTile } from "@/lib/world2d/map-objects"
import { PLAYER_SPAWN_CONFIG } from "@/lib/world2d/spawn/config"
import type { SpawnMapJson, SpawnMapObject } from "@/lib/world2d/spawn"

export type SpawnTile = { tileX: number; tileY: number }

function propValue(obj: SpawnMapObject, name: string): unknown {
  const props = obj.properties
  if (!props) return undefined
  if (Array.isArray(props)) return props.find((entry) => entry.name === name)?.value
  return props[name]
}

function objectKind(obj: SpawnMapObject): string {
  return String(obj.type || obj.class || "")
    .trim()
    .toLowerCase()
}

function objectTile(obj: SpawnMapObject, tilewidth: number): SpawnTile {
  const tileX = propValue(obj, "tile_x")
  const tileY = propValue(obj, "tile_y")
  if (typeof tileX === "number" && typeof tileY === "number") {
    return { tileX, tileY }
  }
  if (tilewidth === 64) return tiledObjectTile(obj.x, obj.y, tilewidth)
  return {
    tileX: Math.floor(obj.x / tilewidth),
    tileY: Math.floor(obj.y / tilewidth),
  }
}

function mapObjects(map: SpawnMapJson): SpawnMapObject[] {
  return map.layers
    .filter((layer) => layer.type === "objectgroup" || layer.name === "objects" || layer.objects)
    .flatMap((layer) => layer.objects ?? [])
}

function asBool(value: unknown): boolean {
  if (typeof value === "boolean") return value
  if (typeof value === "number") return value !== 0
  if (typeof value === "string") {
    const lowered = value.trim().toLowerCase()
    return lowered === "true" || lowered === "1" || lowered === "yes"
  }
  return false
}

/** Geometry only. Spawn reads occupied tiles; it does not roll encounters. */
export function npcTilesFromMap(map: SpawnMapJson): SpawnTile[] {
  const tilewidth = map.tilewidth ?? 64
  return mapObjects(map)
    .filter((obj) => objectKind(obj) === "npc" || objectKind(obj) === "quest_giver")
    .map((obj) => objectTile(obj, tilewidth))
}

export function encounterTriggerTilesFromMap(map: SpawnMapJson): SpawnTile[] {
  const tilewidth = map.tilewidth ?? 64
  const tiles: SpawnTile[] = []
  for (const obj of mapObjects(map)) {
    const kind = objectKind(obj)
    const flagged =
      kind === "encounter" ||
      kind === "enemy" ||
      kind === "thug" ||
      asBool(propValue(obj, "encounter")) ||
      asBool(propValue(obj, "encounterTrigger"))
    if (!flagged) continue
    tiles.push(objectTile(obj, tilewidth))
  }
  return tiles
}

export function warpTilesFromMap(map: SpawnMapJson): SpawnTile[] {
  const tilewidth = map.tilewidth ?? 64
  return mapObjects(map)
    .filter((obj) => objectKind(obj) === "warp" || objectKind(obj) === "travel")
    .map((obj) => objectTile(obj, tilewidth))
}

export function chebyshev(a: SpawnTile, b: SpawnTile): number {
  return Math.max(Math.abs(a.tileX - b.tileX), Math.abs(a.tileY - b.tileY))
}

export function isNearAnyTile(
  tile: SpawnTile,
  others: readonly SpawnTile[],
  radius: number = PLAYER_SPAWN_CONFIG.clearanceTiles,
): boolean {
  return others.some((other) => chebyshev(tile, other) <= radius)
}

export function collectSpawnExclusionTiles(
  map: SpawnMapJson,
  extra: readonly SpawnTile[] = [],
): SpawnTile[] {
  return [...npcTilesFromMap(map), ...encounterTriggerTilesFromMap(map), ...extra]
}
