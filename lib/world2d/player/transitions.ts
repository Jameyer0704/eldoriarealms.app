import { LOGICAL_TILE_PX } from "@/lib/world2d/constants"
import { canonicalHotspotId } from "@/lib/world2d/hotspot-ids"
import { tiledObjectTile } from "@/lib/world2d/map-objects"
import type { CollisionGrid, World2dPersistedPosition, World2dSliceRegionId } from "@/lib/world2d/types"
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
  tileX?: number
  tileY?: number
  standTileX?: number
  standTileY?: number
  locationId?: string
}

export type WorldSpawnPoint = {
  id: string
  x: number
  y: number
  tileX?: number
  tileY?: number
}

export type WorldMapNpc = {
  npcId: string
  hotspotId: string
  tileX: number
  tileY: number
  x: number
  y: number
  locationId: string
  facing?: "left" | "right"
}

export type WorldMapHotspot = {
  hotspotId: string
  tileX: number
  tileY: number
  locationId: string
}

export type ParsedMapObjects = {
  spawns: WorldSpawnPoint[]
  doors: WorldDoor[]
  npcs: WorldMapNpc[]
  hotspots: WorldMapHotspot[]
  raw: TiledMapObject[]
}

export type ParseMapObjectsOptions = {
  tilewidth?: number
  scale?: number
  collision?: CollisionGrid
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

function asFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) {
    return Number(value)
  }
  return null
}

function objectTile(
  obj: TiledMapObject,
  options?: ParseMapObjectsOptions,
): { tileX: number; tileY: number } | null {
  const tileX = asFiniteNumber(propValue(obj, "tile_x"))
  const tileY = asFiniteNumber(propValue(obj, "tile_y"))
  if (tileX !== null && tileY !== null) return { tileX, tileY }
  if (!options) return null
  const tilewidth = options.tilewidth ?? LOGICAL_TILE_PX
  if (tilewidth === 64) return tiledObjectTile(obj.x, obj.y, tilewidth)
  return {
    tileX: Math.floor(obj.x / tilewidth),
    tileY: Math.floor(obj.y / tilewidth),
  }
}

function standTile(
  collision: CollisionGrid | undefined,
  tileX: number,
  tileY: number,
): { standTileX: number; standTileY: number } {
  if (!collision || collision.walkable[tileY]?.[tileX]) {
    return { standTileX: tileX, standTileY: tileY }
  }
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

function logicalRect(
  obj: TiledMapObject,
  tile: { tileX: number; tileY: number } | null,
  options?: ParseMapObjectsOptions,
): { x: number; y: number; width: number; height: number } {
  if (tile && options) {
    return {
      x: tile.tileX * LOGICAL_TILE_PX,
      y: tile.tileY * LOGICAL_TILE_PX,
      width: LOGICAL_TILE_PX,
      height: LOGICAL_TILE_PX,
    }
  }
  const scale = options?.scale ?? 1
  return {
    x: obj.x * scale,
    y: obj.y * scale,
    width: (obj.width ?? LOGICAL_TILE_PX) * scale,
    height: (obj.height ?? LOGICAL_TILE_PX) * scale,
  }
}

function hotspotIdForNpc(
  npcId: string,
  tileX: number,
  tileY: number,
  hotspots: WorldMapHotspot[],
): string {
  const named = hotspots.find(
    (hotspot) =>
      hotspot.hotspotId === canonicalHotspotId(`hs-npc-${npcId}`) ||
      hotspot.hotspotId === `hs-npc-${npcId}`,
  )
  if (named) return named.hotspotId
  const sameTile = hotspots.find(
    (hotspot) =>
      hotspot.tileX === tileX &&
      hotspot.tileY === tileY &&
      (hotspot.hotspotId.includes("npc") || hotspot.hotspotId.includes(npcId)),
  )
  if (sameTile) return sameTile.hotspotId
  return canonicalHotspotId(`hs-npc-${npcId}`)
}

export function parseMapObjects(
  objects: TiledMapObject[] | undefined | null,
  options?: ParseMapObjectsOptions,
): ParsedMapObjects {
  const raw = objects ?? []
  const spawns: WorldSpawnPoint[] = []
  const doors: WorldDoor[] = []
  const hotspots: WorldMapHotspot[] = []
  const npcSeeds: Array<{
    npcId: string
    tileX: number
    tileY: number
    locationId: string
    facing?: "left" | "right"
  }> = []

  for (const obj of raw) {
    const kind = objectKind(obj)
    const tile = objectTile(obj, options)
    if (kind === "spawn") {
      spawns.push({
        id: asString(propValue(obj, "spawnKey"), asString(propValue(obj, "id"), obj.name || "default")),
        x: tile && options ? tile.tileX * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2 : obj.x + (obj.width ?? 0) / 2,
        y: tile && options ? tile.tileY * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2 : obj.y + (obj.height ?? 0),
        ...(tile ? { tileX: tile.tileX, tileY: tile.tileY } : {}),
      })
      continue
    }
    if (kind === "door" || kind === "travel" || kind === "warp") {
      const doorKind = kind === "door" ? "door" : "travel"
      const rect = logicalRect(obj, tile, options)
      const scale = options?.scale ?? 1
      const stand = tile ? standTile(options?.collision, tile.tileX, tile.tileY) : null
      doors.push({
        kind: doorKind,
        id: obj.name || `${doorKind}-${obj.id ?? doors.length}`,
        x: rect.x,
        y: rect.y,
        width: doorKind === "travel" && options ? (obj.width ?? options.tilewidth ?? LOGICAL_TILE_PX) * scale : rect.width,
        height:
          doorKind === "travel" && options ? (obj.height ?? options.tilewidth ?? LOGICAL_TILE_PX) * scale : rect.height,
        targetMap: asString(propValue(obj, "toRegionId"), asString(propValue(obj, "target_map"))),
        targetSpawn: asString(
          propValue(obj, "toSpawnKey"),
          asString(propValue(obj, "target_spawn"), "default"),
        ),
        locked: asBool(propValue(obj, "locked")),
        label: asString(propValue(obj, "label"), obj.name || doorKind),
        ...(tile
          ? {
              tileX: tile.tileX,
              tileY: tile.tileY,
              standTileX: stand?.standTileX ?? tile.tileX,
              standTileY: stand?.standTileY ?? tile.tileY,
            }
          : {}),
        ...(asString(propValue(obj, "locationId"), asString(propValue(obj, "location_id")))
          ? { locationId: asString(propValue(obj, "locationId"), asString(propValue(obj, "location_id"))) }
          : {}),
      })
      continue
    }
    if (kind === "hotspot" && tile) {
      hotspots.push({
        hotspotId: canonicalHotspotId(
          asString(propValue(obj, "hotspot_id"), obj.name || `hotspot-${obj.id ?? hotspots.length}`),
        ),
        tileX: tile.tileX,
        tileY: tile.tileY,
        locationId: asString(propValue(obj, "locationId"), asString(propValue(obj, "location_id"))),
      })
      continue
    }
    if ((kind === "npc" || kind === "quest_giver") && tile) {
      const npcId = asString(propValue(obj, "npcId"), asString(propValue(obj, "npc_id"), obj.name || ""))
      if (!npcId) continue
      if (npcSeeds.some((seed) => seed.npcId === npcId)) continue
      const facingRaw = asString(propValue(obj, "facing"))
      npcSeeds.push({
        npcId,
        tileX: tile.tileX,
        tileY: tile.tileY,
        locationId: asString(
          propValue(obj, "locationId"),
          asString(propValue(obj, "location_id"), asString(propValue(obj, "area"))),
        ),
        ...(facingRaw === "left" || facingRaw === "right" ? { facing: facingRaw } : {}),
      })
    }
  }

  const npcs: WorldMapNpc[] = npcSeeds.map((seed) => ({
    npcId: seed.npcId,
    hotspotId: hotspotIdForNpc(seed.npcId, seed.tileX, seed.tileY, hotspots),
    tileX: seed.tileX,
    tileY: seed.tileY,
    x: seed.tileX * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2,
    y: seed.tileY * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2,
    locationId: seed.locationId,
    ...(seed.facing ? { facing: seed.facing } : {}),
  }))

  return { spawns, doors, npcs, hotspots, raw }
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

/**
 * E opens a location door from its stand tile or a short pad.
 * Travel warps fire only from the stand tile so a return landing cannot
 * immediately sail back with a nearby E press.
 */
export function findDoorForInteract(
  doors: WorldDoor[],
  tileX: number,
  tileY: number,
  x: number,
  y: number,
  pad = 18,
): WorldDoor | null {
  const stand = findDoorAtStand(doors, tileX, tileY)
  if (stand) return stand
  return (
    doors.find((door) => door.kind !== "travel" && doorContainsPoint(door, x, y, pad)) ?? null
  )
}

/** Location doors sit on blocked tiles. Interact from the adjacent stand tile. */
export function findDoorAtStand(doors: WorldDoor[], tileX: number, tileY: number): WorldDoor | null {
  return (
    doors.find((door) => {
      if (door.kind === "travel") {
        return door.tileX === tileX && door.tileY === tileY
      }
      const standX = door.standTileX ?? door.tileX
      const standY = door.standTileY ?? door.tileY
      return standX === tileX && standY === tileY
    }) ?? null
  )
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
    tileX: warp.tileX,
    tileY: warp.tileY,
    standTileX: warp.tileX,
    standTileY: warp.tileY,
  }
}
