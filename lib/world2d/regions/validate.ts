import { collisionGridFromTiledLayer } from "@/lib/world2d/player/collision"
import type { TiledMapJson } from "@/lib/world2d/player/map-contract"
import { parseMapObjects } from "@/lib/world2d/player/transitions"
import { tiledObjectTile } from "@/lib/world2d/map-objects"

export const REQUIRED_TILE_LAYERS = ["ground", "decor", "collision", "above"] as const

export type MapValidationIssue = {
  code: string
  message: string
}

type RawObject = {
  name?: string
  type?: string
  class?: string
  x?: number
  y?: number
  properties?: Array<{ name: string; value: unknown }> | Record<string, unknown>
}

function objectKind(object: RawObject): string {
  return String(object.type || object.class || "")
    .trim()
    .toLowerCase()
}

function prop(object: RawObject, name: string): unknown {
  const props = object.properties
  if (!props) return undefined
  if (Array.isArray(props)) return props.find((entry) => entry.name === name)?.value
  return props[name]
}

function objectTile(object: RawObject, tilewidth: number): { tileX: number; tileY: number } | null {
  const tileX = prop(object, "tile_x")
  const tileY = prop(object, "tile_y")
  if (typeof tileX === "number" && typeof tileY === "number") return { tileX, tileY }
  if (typeof object.x !== "number" || typeof object.y !== "number") return null
  if (tilewidth === 64) return tiledObjectTile(object.x, object.y, tilewidth)
  return { tileX: Math.floor(object.x / tilewidth), tileY: Math.floor(object.y / tilewidth) }
}

function walkable(
  collision: { walkable: boolean[][] },
  tileX: number,
  tileY: number,
): boolean {
  return Boolean(collision.walkable[tileY]?.[tileX])
}

function standOrSelf(
  collision: { walkable: boolean[][] },
  tileX: number,
  tileY: number,
): boolean {
  if (walkable(collision, tileX, tileY)) return true
  return (
    walkable(collision, tileX, tileY + 1) ||
    walkable(collision, tileX, tileY - 1) ||
    walkable(collision, tileX + 1, tileY) ||
    walkable(collision, tileX - 1, tileY)
  )
}

export function validateWorldRegionMap(
  json: TiledMapJson,
  options?: {
    destinationMaps?: Map<string, TiledMapJson>
  },
): MapValidationIssue[] {
  const issues: MapValidationIssue[] = []
  const cols = json.width
  const rows = json.height
  const tilewidth = json.tilewidth || 64

  for (const name of REQUIRED_TILE_LAYERS) {
    const layer = json.layers.find((entry) => entry.name === name)
    if (!layer || layer.type !== "tilelayer") {
      issues.push({ code: "layer_missing", message: `missing tile layer ${name}` })
      continue
    }
    if (!layer.data || layer.data.length !== cols * rows) {
      issues.push({ code: "layer_size", message: `${name} data length mismatch` })
    }
  }

  const objectLayer =
    json.layers.find((layer) => layer.type === "objectgroup" && layer.name === "objects") ??
    json.layers.find((layer) => layer.type === "objectgroup")
  if (!objectLayer) {
    issues.push({ code: "objects_missing", message: "missing objects layer" })
  }

  const ground = json.layers.find((layer) => layer.name === "ground")
  if (ground?.data) {
    for (let i = 0; i < ground.data.length; i++) {
      if (!ground.data[i]) {
        issues.push({
          code: "ground_empty",
          message: `empty ground at ${i % cols},${Math.floor(i / cols)}`,
        })
        break
      }
    }
  }

  const collisionLayer = json.layers.find((layer) => layer.name === "collision")
  const collision = collisionGridFromTiledLayer(
    collisionLayer
      ? { ...collisionLayer, width: collisionLayer.width ?? cols, height: collisionLayer.height ?? rows }
      : null,
  )
  if (!collision) {
    issues.push({ code: "collision_missing", message: "collision layer missing or unreadable" })
    return issues
  }
  if (!collision.walkable.some((row) => row.some((cell) => !cell))) {
    issues.push({ code: "collision_empty", message: "collision layer has no blocked tiles" })
  }
  if (!collision.walkable.some((row) => row.some(Boolean))) {
    issues.push({ code: "collision_full", message: "collision layer has no walkable tiles" })
  }

  const rawObjects = (objectLayer?.objects ?? []) as RawObject[]
  const parsed = parseMapObjects(rawObjects as never, { tilewidth, scale: tilewidth === 64 ? 0.5 : 1, collision })
  if (parsed.spawns.length < 3) {
    issues.push({
      code: "spawn_count",
      message: `need at least 3 spawn points, found ${parsed.spawns.length}`,
    })
  }

  for (const spawn of parsed.spawns) {
    if (spawn.tileX == null || spawn.tileY == null) {
      issues.push({ code: "spawn_tile", message: `spawn ${spawn.id} has no tile` })
      continue
    }
    if (!walkable(collision, spawn.tileX, spawn.tileY)) {
      issues.push({
        code: "spawn_wall",
        message: `spawn ${spawn.id} sits on a wall at ${spawn.tileX},${spawn.tileY}`,
      })
    }
  }

  for (const object of rawObjects) {
    const kind = objectKind(object)
    if (kind !== "warp" && kind !== "door" && kind !== "travel") continue
    const tile = objectTile(object, tilewidth)
    if (!tile) {
      issues.push({ code: "transition_tile", message: `${object.name ?? kind} has no tile` })
      continue
    }
    const standOk = kind === "door" ? standOrSelf(collision, tile.tileX, tile.tileY) : walkable(collision, tile.tileX, tile.tileY)
    if (!standOk) {
      issues.push({
        code: "transition_wall",
        message: `${object.name ?? kind} transitions into a wall at ${tile.tileX},${tile.tileY}`,
      })
    }

    const targetMap = String(prop(object, "toRegionId") ?? prop(object, "target_map") ?? "")
    const targetSpawn = String(prop(object, "toSpawnKey") ?? prop(object, "target_spawn") ?? "default")
    if (!targetMap || !options?.destinationMaps) continue
    const destId = targetMap.replace(/\.tmj$/i, "").split("/").pop() ?? targetMap
    const dest = options.destinationMaps.get(destId)
    if (!dest) {
      issues.push({
        code: "transition_dest_missing",
        message: `${object.name ?? kind} targets missing map ${destId}`,
      })
      continue
    }
    const destCollisionLayer = dest.layers.find((layer) => layer.name === "collision")
    const destCollision = collisionGridFromTiledLayer(
      destCollisionLayer
        ? {
            ...destCollisionLayer,
            width: destCollisionLayer.width ?? dest.width,
            height: destCollisionLayer.height ?? dest.height,
          }
        : null,
    )
    const destObjects =
      dest.layers.find((layer) => layer.type === "objectgroup" && layer.name === "objects")?.objects ?? []
    const destParsed = parseMapObjects(destObjects as never, {
      tilewidth: dest.tilewidth || 64,
      scale: (dest.tilewidth || 64) === 64 ? 0.5 : 1,
      ...(destCollision ? { collision: destCollision } : {}),
    })
    const spawn =
      destParsed.spawns.find((entry) => entry.id === targetSpawn) ??
      destParsed.spawns.find((entry) => entry.id === "default")
    if (!spawn || spawn.tileX == null || spawn.tileY == null) {
      issues.push({
        code: "transition_spawn_missing",
        message: `${object.name ?? kind} spawn ${targetSpawn} missing on ${destId}`,
      })
      continue
    }
    if (destCollision && !walkable(destCollision, spawn.tileX, spawn.tileY)) {
      issues.push({
        code: "transition_dest_wall",
        message: `${object.name ?? kind} arrives in a wall on ${destId} at ${spawn.tileX},${spawn.tileY}`,
      })
    }
  }

  return issues
}

export function assertWorldRegionMap(
  json: TiledMapJson,
  options?: { destinationMaps?: Map<string, TiledMapJson> },
): void {
  const issues = validateWorldRegionMap(json, options)
  if (issues.length) {
    throw new Error(issues.map((issue) => `${issue.code}:${issue.message}`).join("; "))
  }
}
