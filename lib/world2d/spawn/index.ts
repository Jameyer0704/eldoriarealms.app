import harborEstuaryMap from "@/public/world/maps/harbor_estuary.tmj"
import rivervaleMap from "@/public/world/maps/rivervale.tmj"
import { LOGICAL_TILE_PX } from "@/lib/world2d/constants"
import { isWalkableTile, tileCenterPx } from "@/lib/world2d/collision-grid"
import { feetStepBlocked } from "@/lib/world2d/player/collision"
import { tiledObjectTile } from "@/lib/world2d/map-objects"
import type { CollisionGrid, World2dPersistedPosition, World2dSliceRegionId } from "@/lib/world2d/types"
import { getOrCreateSessionSpawnSeed, mulberry32 } from "@/lib/world2d/spawn/rng"
import { PLAYER_SPAWN_CONFIG } from "@/lib/world2d/spawn/config"
import {
  chebyshev,
  collectSpawnExclusionTiles,
  isNearAnyTile,
  npcTilesFromMap,
  warpTilesFromMap,
  type SpawnTile,
} from "@/lib/world2d/spawn/exclusions"

export { getOrCreateSessionSpawnSeed, hashSeed, mulberry32 } from "@/lib/world2d/spawn/rng"
export { PLAYER_SPAWN_CONFIG } from "@/lib/world2d/spawn/config"
export {
  collectSpawnExclusionTiles,
  encounterTriggerTilesFromMap,
  npcTilesFromMap,
} from "@/lib/world2d/spawn/exclusions"

export const WATER_TILESET_FIRST_GID = 41
export const WATER_TILESET_LAST_GID = 60

export type SpawnMapObject = {
  name?: string
  type?: string
  class?: string
  x: number
  y: number
  width?: number
  height?: number
  properties?: Array<{ name: string; value: unknown }> | Record<string, unknown>
}

export type SpawnMapJson = {
  width: number
  height: number
  tilewidth?: number
  layers: Array<{
    name: string
    type?: string
    data?: number[]
    objects?: SpawnMapObject[]
  }>
}

export type World2dSpawnPoint = {
  id: string
  regionId: string
  tileX: number
  tileY: number
  weight: number
  spawnKey: string
}

export type RegionSpawnCatalog = {
  regionId: string
  map: SpawnMapJson
  collision: CollisionGrid
  water?: boolean[][]
  exclusionTiles?: SpawnTile[]
}

const SHIPPED_MAPS: Record<World2dSliceRegionId, SpawnMapJson> = {
  harbor_estuary: harborEstuaryMap as SpawnMapJson,
  rivervale: rivervaleMap as SpawnMapJson,
}

function propValue(obj: SpawnMapObject, name: string): unknown {
  const props = obj.properties
  if (!props) return undefined
  if (Array.isArray(props)) return props.find((entry) => entry.name === name)?.value
  return props[name]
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

function asNumber(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) {
    return Number(value)
  }
  return fallback
}

function objectKind(obj: SpawnMapObject): string {
  return String(obj.type || obj.class || "")
    .trim()
    .toLowerCase()
}

function isSpawnObject(obj: SpawnMapObject): boolean {
  if (objectKind(obj) === "spawn") return true
  return asBool(propValue(obj, "spawn"))
}

function objectTile(obj: SpawnMapObject, tilewidth: number): { tileX: number; tileY: number } {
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

function cleanGid(gid: number): number {
  return gid & 0x1fffffff
}

function isWaterGid(gid: number): boolean {
  const clean = cleanGid(gid)
  return clean >= WATER_TILESET_FIRST_GID && clean <= WATER_TILESET_LAST_GID
}

export function waterMaskFromMap(map: SpawnMapJson): boolean[][] {
  const cols = map.width
  const rows = map.height
  const ground = map.layers.find((layer) => layer.name === "ground")?.data
  const decor = map.layers.find((layer) => layer.name === "decor")?.data
  const waterLayer = map.layers.find((layer) => layer.name === "water")?.data
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) => {
      const index = row * cols + col
      if (waterLayer && (waterLayer[index] ?? 0) !== 0) return true
      if (ground && isWaterGid(ground[index] ?? 0)) return true
      if (decor && isWaterGid(decor[index] ?? 0)) return true
      return false
    }),
  )
}

export function collisionFromMap(map: SpawnMapJson): CollisionGrid {
  const layer = map.layers.find((entry) => entry.name === "collision")
  const cols = map.width
  const rows = map.height
  const data = layer?.data ?? []
  return {
    cols,
    rows,
    walkable: Array.from({ length: rows }, (_, row) =>
      Array.from({ length: cols }, (_, col) => (data[row * cols + col] ?? 0) === 0),
    ),
  }
}

export function parseSpawnPointsFromMap(map: SpawnMapJson, regionId: string): World2dSpawnPoint[] {
  const tilewidth = map.tilewidth ?? 64
  const objects = map.layers
    .filter((layer) => layer.type === "objectgroup" || layer.name === "objects" || layer.objects)
    .flatMap((layer) => layer.objects ?? [])
  const points: World2dSpawnPoint[] = []
  for (const obj of objects) {
    if (!isSpawnObject(obj)) continue
    const tile = objectTile(obj, tilewidth)
    const spawnKey = String(propValue(obj, "spawnKey") ?? propValue(obj, "id") ?? obj.name ?? "default")
    const region = String(propValue(obj, "region") ?? regionId)
    points.push({
      id: String(obj.name || spawnKey),
      regionId: region,
      tileX: tile.tileX,
      tileY: tile.tileY,
      weight: Math.max(0, asNumber(propValue(obj, "weight"), 1)),
      spawnKey,
    })
  }
  return points
}

export function isWaterTile(water: boolean[][] | undefined, tileX: number, tileY: number): boolean {
  return water?.[tileY]?.[tileX] === true
}

export function isValidSpawnTile(
  collision: CollisionGrid,
  tileX: number,
  tileY: number,
  water?: boolean[][],
): boolean {
  if (!isWalkableTile(collision, tileX, tileY)) return false
  if (isWaterTile(water, tileX, tileY)) return false
  const feet = tileCenterPx(tileX, tileY)
  if (feetStepBlocked(collision, feet.x, feet.y, LOGICAL_TILE_PX)) return false
  return true
}

export function spawnExclusionTiles(catalog: RegionSpawnCatalog): SpawnTile[] {
  return catalog.exclusionTiles ?? collectSpawnExclusionTiles(catalog.map)
}

export function isSafePlayerSpawnTile(
  catalog: RegionSpawnCatalog,
  tileX: number,
  tileY: number,
): boolean {
  if (!isValidSpawnTile(catalog.collision, tileX, tileY, catalog.water)) return false
  if (isNearAnyTile({ tileX, tileY }, spawnExclusionTiles(catalog))) return false
  return true
}

/** Spawn tiles stay off every NPC tile and its eight neighbors. */
export function isClearOfNpcTiles(
  catalog: RegionSpawnCatalog,
  tileX: number,
  tileY: number,
): boolean {
  return !isNearAnyTile({ tileX, tileY }, npcTilesFromMap(catalog.map))
}

function nearestNpcClearSpawnTile(
  catalog: RegionSpawnCatalog,
  tileX: number,
  tileY: number,
): SpawnTile | null {
  const maxRadius = Math.max(catalog.collision.cols, catalog.collision.rows)
  for (let radius = 1; radius <= maxRadius; radius++) {
    const candidates: SpawnTile[] = []
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue
        const next = { tileX: tileX + dx, tileY: tileY + dy }
        if (!isValidSpawnTile(catalog.collision, next.tileX, next.tileY, catalog.water)) continue
        if (!isClearOfNpcTiles(catalog, next.tileX, next.tileY)) continue
        candidates.push(next)
      }
    }
    candidates.sort(
      (a, b) =>
        a.tileY - b.tileY ||
        Math.abs(a.tileX - tileX) - Math.abs(b.tileX - tileX) ||
        a.tileX - b.tileX,
    )
    if (candidates[0]) return candidates[0]
  }
  return null
}

export function validSpawnPoints(
  points: World2dSpawnPoint[],
  catalog: RegionSpawnCatalog,
): World2dSpawnPoint[] {
  return points.filter(
    (point) =>
      point.weight > 0 &&
      point.regionId === catalog.regionId &&
      isSafePlayerSpawnTile(catalog, point.tileX, point.tileY),
  )
}

function isTravelSpawnKey(spawnKey: string): boolean {
  return spawnKey.startsWith("from:")
}

/** One step off a travel landing must not stand on the return warp. */
export const TRAVEL_ARRIVAL_WARP_CLEARANCE = 2

function tileClearOfWarps(tile: SpawnTile, warps: readonly SpawnTile[], clearance: number): boolean {
  return warps.every((warp) => chebyshev(tile, warp) >= clearance)
}

function travelArrivalTile(
  catalog: RegionSpawnCatalog,
  tileX: number,
  tileY: number,
): SpawnTile {
  const warps = warpTilesFromMap(catalog.map)
  const origin = { tileX, tileY }
  if (
    tileClearOfWarps(origin, warps, TRAVEL_ARRIVAL_WARP_CLEARANCE) &&
    isValidSpawnTile(catalog.collision, tileX, tileY, catalog.water) &&
    isClearOfNpcTiles(catalog, tileX, tileY)
  ) {
    return origin
  }

  for (let radius = 1; radius <= 12; radius++) {
    const candidates: SpawnTile[] = []
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue
        const next = { tileX: tileX + dx, tileY: tileY + dy }
        if (!tileClearOfWarps(next, warps, TRAVEL_ARRIVAL_WARP_CLEARANCE)) continue
        if (!isValidSpawnTile(catalog.collision, next.tileX, next.tileY, catalog.water)) continue
        if (!isClearOfNpcTiles(catalog, next.tileX, next.tileY)) continue
        candidates.push(next)
      }
    }
    candidates.sort((a, b) => a.tileY - b.tileY || Math.abs(a.tileX - tileX) - Math.abs(b.tileX - tileX) || a.tileX - b.tileX)
    if (candidates[0]) return candidates[0]
  }
  if (isClearOfNpcTiles(catalog, origin.tileX, origin.tileY)) return origin
  return nearestNpcClearSpawnTile(catalog, origin.tileX, origin.tileY) ?? origin
}

export function collectPlayerSpawnCandidates(catalog: RegionSpawnCatalog): World2dSpawnPoint[] {
  const authored = validSpawnPoints(
    parseSpawnPointsFromMap(catalog.map, catalog.regionId).filter(
      (point) => !isTravelSpawnKey(point.spawnKey),
    ),
    catalog,
  )
  const warps = warpTilesFromMap(catalog.map)
  const origin =
    authored[0] ??
    parseSpawnPointsFromMap(catalog.map, catalog.regionId).find((point) => point.spawnKey === "default")
  const nearby: World2dSpawnPoint[] = []
  if (origin) {
    for (let row = 0; row < catalog.collision.rows; row++) {
      for (let col = 0; col < catalog.collision.cols; col++) {
        if (
          Math.max(Math.abs(col - origin.tileX), Math.abs(row - origin.tileY)) >
          PLAYER_SPAWN_CONFIG.startRadiusTiles
        ) {
          continue
        }
        if (!isSafePlayerSpawnTile(catalog, col, row)) continue
        if (isNearAnyTile({ tileX: col, tileY: row }, warps, 0)) continue
        if (authored.some((point) => point.tileX === col && point.tileY === row)) continue
        nearby.push({
          id: `nearby-${col}-${row}`,
          regionId: catalog.regionId,
          tileX: col,
          tileY: row,
          weight: PLAYER_SPAWN_CONFIG.nearbyWeight,
          spawnKey: "default",
        })
      }
    }
  }
  return [
    ...authored.map((point) => ({ ...point, weight: point.weight * PLAYER_SPAWN_CONFIG.authoredWeight })),
    ...nearby,
  ]
}

export function chooseWeightedSpawn(
  points: World2dSpawnPoint[],
  rng: () => number,
): World2dSpawnPoint | null {
  const usable = points.filter((point) => point.weight > 0)
  const total = usable.reduce((sum, point) => sum + point.weight, 0)
  if (total <= 0) return null
  let ticket = rng() * total
  for (const point of usable) {
    ticket -= point.weight
    if (ticket <= 0) return point
  }
  return usable[usable.length - 1] ?? null
}

export function firstWalkableFallback(
  collision: CollisionGrid,
  water?: boolean[][],
  catalog?: RegionSpawnCatalog,
): { tileX: number; tileY: number } | null {
  for (let row = 0; row < collision.rows; row++) {
    for (let col = 0; col < collision.cols; col++) {
      if (catalog) {
        if (isSafePlayerSpawnTile(catalog, col, row)) return { tileX: col, tileY: row }
        continue
      }
      if (isValidSpawnTile(collision, col, row, water)) return { tileX: col, tileY: row }
    }
  }
  return null
}

export function shippedRegionCatalog(
  regionId: World2dSliceRegionId,
  extraExclusionTiles: SpawnTile[] = [],
): RegionSpawnCatalog {
  const map = SHIPPED_MAPS[regionId]
  return {
    regionId,
    map,
    collision: collisionFromMap(map),
    water: waterMaskFromMap(map),
    exclusionTiles: collectSpawnExclusionTiles(map, extraExclusionTiles),
  }
}

export function collectShippedSpawnCatalogs(
  regionId?: World2dSliceRegionId,
  extraExclusionTiles: SpawnTile[] = [],
): RegionSpawnCatalog[] {
  return (Object.keys(SHIPPED_MAPS) as World2dSliceRegionId[]).map((id) =>
    shippedRegionCatalog(id, id === regionId ? extraExclusionTiles : []),
  )
}

export type ResolvePlayableSpawnInput = {
  sessionId: string
  regionId: World2dSliceRegionId
  persisted?: World2dPersistedPosition | null
  spawnKey?: string
  catalogs?: RegionSpawnCatalog[]
  seed?: number
  exclusionTiles?: SpawnTile[]
}

function catalogFor(
  regionId: string,
  catalogs: RegionSpawnCatalog[],
): RegionSpawnCatalog | null {
  return catalogs.find((entry) => entry.regionId === regionId) ?? null
}

function positionFromTile(
  regionId: World2dSliceRegionId,
  tileX: number,
  tileY: number,
  facing: World2dPersistedPosition["facing"] = "down",
): World2dPersistedPosition {
  return { regionId, tileX, tileY, facing }
}

/**
 * Play spawn:
 * 1. Keep a valid persisted tile.
 * 2. Honor a named travel spawn key when it is valid.
 * 3. Otherwise pick a weighted valid spawn for this region with the session seed.
 * 4. Fall back to the authored default, then the first valid walkable tile.
 */
function catalogsForSpawn(input: ResolvePlayableSpawnInput): RegionSpawnCatalog[] {
  const catalogs =
    input.catalogs ?? collectShippedSpawnCatalogs(input.regionId, input.exclusionTiles ?? [])
  if (!input.exclusionTiles?.length) return catalogs
  return catalogs.map((entry) => {
    if (entry.regionId !== input.regionId) return entry
    return {
      ...entry,
      exclusionTiles: [
        ...(entry.exclusionTiles ?? collectSpawnExclusionTiles(entry.map)),
        ...input.exclusionTiles!,
      ],
    }
  })
}

export function resolvePlayableSpawn(input: ResolvePlayableSpawnInput): World2dPersistedPosition {
  const catalogs = catalogsForSpawn(input)
  const catalog = catalogFor(input.regionId, catalogs)
  const persisted = input.persisted
  if (
    catalog &&
    persisted &&
    persisted.regionId === input.regionId &&
    isValidSpawnTile(catalog.collision, persisted.tileX, persisted.tileY, catalog.water)
  ) {
    if (isClearOfNpcTiles(catalog, persisted.tileX, persisted.tileY)) return persisted
    const cleared = nearestNpcClearSpawnTile(catalog, persisted.tileX, persisted.tileY)
    if (cleared) {
      return positionFromTile(input.regionId, cleared.tileX, cleared.tileY, persisted.facing)
    }
  }

  const spawnKey = input.spawnKey ?? "default"
  const points = catalogs.flatMap((entry) => parseSpawnPointsFromMap(entry.map, entry.regionId))
  if (catalog && spawnKey !== "default") {
    const named = points.find(
      (point) => point.regionId === input.regionId && point.spawnKey === spawnKey,
    )
    if (named && isSafePlayerSpawnTile(catalog, named.tileX, named.tileY)) {
      const arrival = isTravelSpawnKey(spawnKey)
        ? travelArrivalTile(catalog, named.tileX, named.tileY)
        : named
      return positionFromTile(input.regionId, arrival.tileX, arrival.tileY)
    }
  }

  if (catalog) {
    const valid = collectPlayerSpawnCandidates(catalog)
    const seed = input.seed ?? getOrCreateSessionSpawnSeed(input.sessionId)
    const chosen = chooseWeightedSpawn(valid, mulberry32(seed))
    if (chosen) return positionFromTile(input.regionId, chosen.tileX, chosen.tileY)

    const authoredDefault = points.find(
      (point) => point.regionId === input.regionId && point.spawnKey === "default",
    )
    if (authoredDefault && isSafePlayerSpawnTile(catalog, authoredDefault.tileX, authoredDefault.tileY)) {
      return positionFromTile(input.regionId, authoredDefault.tileX, authoredDefault.tileY)
    }

    const walkable = firstWalkableFallback(catalog.collision, catalog.water, catalog)
    if (walkable) return positionFromTile(input.regionId, walkable.tileX, walkable.tileY)
  }

  return positionFromTile(input.regionId, 48, 28)
}

/** Deterministic fallback used by map-builder and tests. */
export function fallbackSpawnTiles(regionId: World2dSliceRegionId): { tileX: number; tileY: number } {
  const catalog = shippedRegionCatalog(regionId)
  const points = parseSpawnPointsFromMap(catalog.map, regionId)
  const authoredDefault = points.find((point) => point.spawnKey === "default")
  if (authoredDefault && isSafePlayerSpawnTile(catalog, authoredDefault.tileX, authoredDefault.tileY)) {
    return { tileX: authoredDefault.tileX, tileY: authoredDefault.tileY }
  }
  const valid = validSpawnPoints(points, catalog)[0]
  if (valid) return { tileX: valid.tileX, tileY: valid.tileY }
  return firstWalkableFallback(catalog.collision, catalog.water, catalog) ?? { tileX: 48, tileY: 28 }
}
