import type { World2dPersistedPosition, World2dSliceRegionId } from "@/lib/world2d/types"
import { world2dPatch } from "@/lib/world2d/position"

export type MapObjectProperty = { name: string; value: unknown }

export type TiledMapObject = {
  id?: number
  name?: string
  type?: string
  class?: string
  x: number
  y: number
  width?: number
  height?: number
  properties?: MapObjectProperty[] | Record<string, unknown>
}

export type WorldDoor = {
  kind: "door" | "travel"
  id: string
  x: number
  y: number
  width: number
  height: number
  targetMap: string
  targetSpawn: string
  locked: boolean
  label: string
}

export type WorldSpawnPoint = {
  id: string
  x: number
  y: number
}

export type ParsedMapObjects = {
  spawns: WorldSpawnPoint[]
  doors: WorldDoor[]
  raw: TiledMapObject[]
}

function objectKind(obj: TiledMapObject): string {
  return String(obj.type || obj.class || obj.name || "")
    .trim()
    .toLowerCase()
}

function propValue(obj: TiledMapObject, name: string): unknown {
  const props = obj.properties
  if (!props) return undefined
  if (Array.isArray(props)) {
    return props.find((p) => p.name === name)?.value
  }
  return props[name]
}

function asString(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value
  if (typeof value === "number" || typeof value === "boolean") return String(value)
  return fallback
}

function asBool(value: unknown): boolean {
  if (typeof value === "boolean") return value
  if (typeof value === "string") return value.toLowerCase() === "true" || value === "1"
  if (typeof value === "number") return value !== 0
  return false
}

export function parseMapObjects(objects: TiledMapObject[] | undefined | null): ParsedMapObjects {
  const raw = objects ?? []
  const spawns: WorldSpawnPoint[] = []
  const doors: WorldDoor[] = []
  for (const obj of raw) {
    const kind = objectKind(obj)
    if (kind === "spawn") {
      spawns.push({
        id: asString(propValue(obj, "id"), obj.name || "default"),
        x: obj.x + (obj.width ?? 0) / 2,
        y: obj.y + (obj.height ?? 0),
      })
      continue
    }
    if (kind === "door" || kind === "travel") {
      doors.push({
        kind,
        id: obj.name || `${kind}-${obj.id ?? doors.length}`,
        x: obj.x,
        y: obj.y,
        width: obj.width ?? 32,
        height: obj.height ?? 32,
        targetMap: asString(propValue(obj, "target_map")),
        targetSpawn: asString(propValue(obj, "target_spawn"), "default"),
        locked: asBool(propValue(obj, "locked")),
        label: asString(propValue(obj, "label"), obj.name || kind),
      })
    }
  }
  return { spawns, doors, raw }
}

export function normalizeTargetMapId(targetMap: string): string {
  return targetMap
    .trim()
    .replace(/\\/g, "/")
    .split("/")
    .pop()!
    .replace(/\.tmj$/i, "")
}

export function sliceRegionFromTargetMap(targetMap: string): World2dSliceRegionId | null {
  const id = normalizeTargetMapId(targetMap)
  if (id === "harbor_estuary" || id === "rivervale") return id
  return null
}

export function mapUrlForTarget(targetMap: string): string {
  const id = normalizeTargetMapId(targetMap)
  return `/world/maps/${id}.tmj`
}

export function findSpawnPoint(
  spawns: WorldSpawnPoint[],
  spawnId: string,
): WorldSpawnPoint | null {
  return spawns.find((s) => s.id === spawnId) ?? spawns.find((s) => s.id === "default") ?? spawns[0] ?? null
}

export function doorContainsPoint(door: WorldDoor, x: number, y: number, pad = 6): boolean {
  return (
    x >= door.x - pad &&
    x <= door.x + door.width + pad &&
    y >= door.y - pad &&
    y <= door.y + door.height + pad
  )
}

export function findDoorAt(doors: WorldDoor[], x: number, y: number, pad = 6): WorldDoor | null {
  return doors.find((door) => doorContainsPoint(door, x, y, pad)) ?? null
}

export type TransitionPlan = {
  targetMap: string
  targetSpawn: string
  targetUrl: string
  regionId: World2dSliceRegionId | null
  locked: boolean
  label: string
}

export function planDoorTransition(door: WorldDoor): TransitionPlan | null {
  if (!door.targetMap) return null
  return {
    targetMap: normalizeTargetMapId(door.targetMap),
    targetSpawn: door.targetSpawn || "default",
    targetUrl: mapUrlForTarget(door.targetMap),
    regionId: sliceRegionFromTargetMap(door.targetMap),
    locked: door.locked,
    label: door.label,
  }
}

export function persistedPositionAfterTransition(args: {
  currentRegionId: World2dSliceRegionId
  targetMap: string
  tileX: number
  tileY: number
  facing?: World2dPersistedPosition["facing"]
}): World2dPersistedPosition {
  const regionId = sliceRegionFromTargetMap(args.targetMap) ?? args.currentRegionId
  return {
    regionId,
    tileX: args.tileX,
    tileY: args.tileY,
    ...(args.facing ? { facing: args.facing } : {}),
  }
}

export function savePatchAfterTransition(
  pos: World2dPersistedPosition,
): ReturnType<typeof world2dPatch> {
  return world2dPatch(pos)
}

export function regionWarpAsTravel(warp: {
  id: string
  tileX: number
  tileY: number
  toRegionId: World2dSliceRegionId
  toSpawnKey: string
  label: string
  tilePx: number
}): WorldDoor {
  return {
    kind: "travel",
    id: warp.id,
    x: warp.tileX * warp.tilePx,
    y: warp.tileY * warp.tilePx,
    width: warp.tilePx,
    height: warp.tilePx,
    targetMap: warp.toRegionId,
    targetSpawn: warp.toSpawnKey,
    locked: false,
    label: warp.label,
  }
}
