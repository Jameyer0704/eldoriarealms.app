import { readMapContract, type TiledMapJson } from "@/lib/world2d/player/map-contract"
import { findSpawnPoint } from "@/lib/world2d/player/transitions"
import { getWorldRegion, normalizeWorldRegionId, worldRegionMapUrl } from "@/lib/world2d/regions/registry"
import { fallbackSpawn, pickRandomValidSpawn } from "@/lib/world2d/regions/spawn"
import type { LoadedWorldRegionMap, WorldRegionId } from "@/lib/world2d/regions/types"
import { isWorldRegionId } from "@/lib/world2d/regions/registry"
import { validateWorldRegionMap } from "@/lib/world2d/regions/validate"

export type RegionMapFetcher = (url: string) => Promise<TiledMapJson>

const cache = new Map<string, LoadedWorldRegionMap>()

export function clearWorldRegionCache(): void {
  cache.clear()
}

export function parseWorldRegionMap(regionId: string, json: TiledMapJson): LoadedWorldRegionMap {
  const id = normalizeWorldRegionId(regionId)
  if (!isWorldRegionId(id)) throw new Error(`world_region_unknown:${regionId}`)
  const record = getWorldRegion(id)!
  const contract = readMapContract(json)
  if (!contract.collision) throw new Error(`world_region_collision_missing:${id}`)
  const issues = validateWorldRegionMap(json)
  if (issues.length) {
    throw new Error(`world_region_invalid:${id}:${issues.map((issue) => issue.code).join(",")}`)
  }
  return {
    id,
    mapUrl: record.mapUrl,
    json,
    collision: contract.collision,
    objects: contract.objects,
    spawns: contract.objects.spawns,
    doors: contract.objects.doors,
  }
}

export async function defaultRegionMapFetcher(url: string): Promise<TiledMapJson> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`world_region_map_fetch:${url}:${response.status}`)
  return (await response.json()) as TiledMapJson
}

export async function loadWorldRegion(
  regionId: string,
  fetcher: RegionMapFetcher = defaultRegionMapFetcher,
): Promise<LoadedWorldRegionMap> {
  const id = normalizeWorldRegionId(regionId)
  const cached = cache.get(id)
  if (cached) return cached
  const url = worldRegionMapUrl(id)
  if (!url) throw new Error(`world_region_unknown:${regionId}`)
  const json = await fetcher(url)
  const loaded = parseWorldRegionMap(id, json)
  cache.set(id, loaded)
  return loaded
}

export function resolveRegionSpawn(
  loaded: LoadedWorldRegionMap,
  options?: { spawnKey?: string; seed?: number; random?: boolean },
): { tileX: number; tileY: number; id: string } {
  if (options?.random) {
    const picked = pickRandomValidSpawn(loaded.spawns, loaded.collision, options.seed ?? 1)
    if (picked) return picked
  }
  const key = options?.spawnKey ?? getWorldRegion(loaded.id)?.defaultSpawn ?? "default"
  const named = findSpawnPoint(loaded.spawns, key)
  if (named?.tileX != null && named.tileY != null && loaded.collision.walkable[named.tileY]?.[named.tileX]) {
    return { tileX: named.tileX, tileY: named.tileY, id: named.id }
  }
  const fallback = fallbackSpawn(loaded.spawns, loaded.collision, key)
  if (!fallback) throw new Error(`world_region_spawn_missing:${loaded.id}`)
  return fallback
}

export function rememberWorldRegion(loaded: LoadedWorldRegionMap): void {
  cache.set(loaded.id, loaded)
}

export type { WorldRegionId }
