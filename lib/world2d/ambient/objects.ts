import { LOGICAL_TILE_PX } from "@/lib/world2d/constants"
import { normalizeLightKind, type LightKind } from "@/lib/world2d/ambient/flicker"

export type WorldObjectLike = {
  id?: number
  name?: string
  type?: string
  class?: string
  x?: number
  y?: number
  width?: number
  height?: number
  properties?: unknown
}

export type ParsedLight = {
  kind: LightKind
  x: number
  y: number
}

export type ParsedAmbientSource = {
  sound: string
  radiusTiles: number
  x: number
  y: number
}

export type ParsedWorldObjects = {
  lights: ParsedLight[]
  ambient: ParsedAmbientSource[]
  chimneys: Array<{ x: number; y: number }>
}

const GID_MASK = 0x1fffffff

export function tiledGid(raw: number): number {
  return raw & GID_MASK
}

export function objectType(obj: WorldObjectLike): string {
  return String(obj.type || obj.class || obj.name || "").toLowerCase()
}

export function readObjectProperty(obj: WorldObjectLike, key: string): unknown {
  const props = obj.properties
  if (!props) return undefined
  if (Array.isArray(props)) {
    for (const entry of props) {
      if (entry && typeof entry === "object" && "name" in entry && (entry as { name: string }).name === key) {
        return (entry as { value?: unknown }).value
      }
    }
    return undefined
  }
  if (typeof props === "object") {
    return (props as Record<string, unknown>)[key]
  }
  return undefined
}

export function listWorldObjects(objects: unknown, map?: unknown): WorldObjectLike[] {
  const fromArg = coerceObjectList(objects)
  if (fromArg.length) return fromArg
  return objectsFromMap(map)
}

function coerceObjectList(objects: unknown): WorldObjectLike[] {
  if (!objects) return []
  if (Array.isArray(objects)) return objects as WorldObjectLike[]
  if (typeof objects === "object") {
    const record = objects as { objects?: unknown; getObjects?: () => unknown }
    if (Array.isArray(record.objects)) return record.objects as WorldObjectLike[]
    if (typeof record.getObjects === "function") {
      const got = record.getObjects()
      if (Array.isArray(got)) return got as WorldObjectLike[]
    }
  }
  return []
}

function objectsFromMap(map: unknown): WorldObjectLike[] {
  if (!map || typeof map !== "object") return []
  const record = map as {
    getObjectLayer?: (name: string) => { objects?: WorldObjectLike[] } | null
    objects?: Array<{ name?: string; objects?: WorldObjectLike[] }>
    layers?: Array<{ name?: string; type?: string; objects?: WorldObjectLike[] }>
  }
  const named = record.getObjectLayer?.("objects")
  if (named?.objects?.length) return named.objects
  const fromObjects = record.objects?.find((layer) => layer.name === "objects")
  if (fromObjects?.objects?.length) return fromObjects.objects
  const layer = record.layers?.find((entry) => entry.name === "objects" || entry.type === "objectgroup")
  return layer?.objects ?? []
}

export function mapTileWidth(map: unknown): number {
  if (!map || typeof map !== "object") return LOGICAL_TILE_PX
  const record = map as { tileWidth?: number; tilewidth?: number }
  const width = record.tileWidth ?? record.tilewidth
  return typeof width === "number" && width > 0 ? width : LOGICAL_TILE_PX
}

/** Convert Tiled pixel coords into the 32px logical world. */
export function tiledToLogical(value: number, map: unknown): number {
  return value * (LOGICAL_TILE_PX / mapTileWidth(map))
}

export function objectCenterLogical(obj: WorldObjectLike, map: unknown): { x: number; y: number } {
  const x = Number(obj.x ?? 0) + Number(obj.width ?? 0) / 2
  const y = Number(obj.y ?? 0) + Number(obj.height ?? 0) / 2
  return { x: tiledToLogical(x, map), y: tiledToLogical(y, map) }
}

export function parseWorldObjects(objects: unknown, map?: unknown): ParsedWorldObjects {
  const lights: ParsedLight[] = []
  const ambient: ParsedAmbientSource[] = []
  const chimneys: Array<{ x: number; y: number }> = []

  for (const obj of listWorldObjects(objects, map)) {
    const type = objectType(obj)
    const center = objectCenterLogical(obj, map)
    if (type === "light") {
      lights.push({
        kind: normalizeLightKind(readObjectProperty(obj, "kind") ?? obj.name),
        x: center.x,
        y: center.y,
      })
    } else if (type === "ambient") {
      const sound = String(readObjectProperty(obj, "sound") ?? obj.name ?? "")
      const radiusRaw = Number(readObjectProperty(obj, "radius_tiles") ?? readObjectProperty(obj, "radiusTiles"))
      ambient.push({
        sound,
        radiusTiles: Number.isFinite(radiusRaw) && radiusRaw > 0 ? radiusRaw : 8,
        x: center.x,
        y: center.y,
      })
    } else if (type === "chimney" || type === "smoke") {
      chimneys.push(center)
    }
  }

  return { lights, ambient, chimneys }
}

export function playerWorldPoint(player: unknown): { x: number; y: number } | null {
  if (!player || typeof player !== "object") return null
  const record = player as { x?: unknown; y?: unknown; sprite?: unknown }
  if (typeof record.x === "number" && typeof record.y === "number") {
    return { x: record.x, y: record.y }
  }
  if (record.sprite) return playerWorldPoint(record.sprite)
  return null
}
