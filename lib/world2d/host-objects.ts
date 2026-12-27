import { LOGICAL_TILE_PX } from "@/lib/world2d/constants"
import { spawnFromSceneNorm } from "@/lib/world2d/map-builder"
import { tileCenterPx } from "@/lib/world2d/collision-grid"
import {
  canonicalHotspotId,
  canonicalNpcId,
  hotspotIdForCanonicalNpc,
} from "@/lib/world2d/hotspot-ids"
import {
  mapTileWidth,
  objectProps,
  objectType,
  propStringAny,
  resolveTiledObjects,
  type TiledObjectLike,
} from "@/lib/world2d/npc/tiled"
import type { WorldRegionHotspotRef } from "@/lib/world2d/types"

export type HostNpcSpawn = {
  npcId: string
  hotspotId: string
  at: { x: number; y: number }
}

function tiledPointFromLogical(map: unknown, x: number, y: number): { x: number; y: number } {
  const scale = mapTileWidth(map) / LOGICAL_TILE_PX
  return { x: x * scale, y: y * scale }
}

function npcIdFromObject(obj: TiledObjectLike): string | null {
  const type = objectType(obj)
  if (type !== "npc" && type !== "quest_giver") return null
  const props = objectProps(obj)
  const raw = propStringAny(props, ["npc_id", "npcId"]) || obj.name || ""
  return raw ? canonicalNpcId(raw) : null
}

function hotspotIdFromObject(obj: TiledObjectLike): string | null {
  const props = objectProps(obj)
  const raw =
    propStringAny(props, ["hotspot_id", "hotspotId", "exitHotspotId"]) ||
    (obj.name?.startsWith("hs-") ? obj.name : "")
  return raw ? canonicalHotspotId(raw) : null
}

export function mapNpcIds(map: unknown, objects: unknown): Set<string> {
  const ids = new Set<string>()
  for (const obj of resolveTiledObjects(map, objects)) {
    const id = npcIdFromObject(obj)
    if (id) ids.add(id)
  }
  return ids
}

export function fallbackNpcSpawnObjects(input: {
  map: unknown
  existing: unknown
  spawns: HostNpcSpawn[]
  chunkX: number
  chunkY: number
}): TiledObjectLike[] {
  const present = mapNpcIds(input.map, input.existing)
  const out: TiledObjectLike[] = []
  for (const spawn of input.spawns) {
    const npcId = canonicalNpcId(spawn.npcId)
    if (present.has(npcId)) continue
    const tile = spawnFromSceneNorm(spawn.at.x, spawn.at.y, input.chunkX, input.chunkY)
    const feet = tileCenterPx(tile.tileX, tile.tileY)
    const tiled = tiledPointFromLogical(input.map, feet.x, feet.y)
    out.push({
      name: npcId,
      type: "npc",
      point: true,
      x: tiled.x,
      y: tiled.y,
      properties: [
        { name: "npc_id", value: npcId },
        { name: "hotspot_id", value: spawn.hotspotId },
        { name: "behavior", value: "idle" },
      ],
    })
    present.add(npcId)
  }
  return out
}

export function fallbackHotspotMarkerObjects(input: {
  map: unknown
  existing: unknown
  hotspots: WorldRegionHotspotRef[]
}): TiledObjectLike[] {
  const present = new Set<string>()
  for (const obj of resolveTiledObjects(input.map, input.existing)) {
    const id = hotspotIdFromObject(obj)
    if (id) present.add(id)
    const npcId = npcIdFromObject(obj)
    if (npcId) present.add(canonicalHotspotId(hotspotIdForCanonicalNpc(npcId)))
  }
  const out: TiledObjectLike[] = []
  for (const hs of input.hotspots) {
    const id = canonicalHotspotId(hs.hotspotId)
    if (present.has(id)) continue
    const feet = tileCenterPx(hs.standTileX, hs.standTileY)
    const tiled = tiledPointFromLogical(input.map, feet.x, feet.y)
    out.push({
      name: hs.hotspotId,
      type: "hotspot",
      point: true,
      x: tiled.x,
      y: tiled.y,
      properties: [
        { name: "hotspot_id", value: hs.hotspotId },
        { name: "location_id", value: hs.locationId },
      ],
    })
    present.add(id)
  }
  return out
}

export function mergeHostMapObjects(input: {
  map: unknown
  objects: unknown
  fallbackSpawns: HostNpcSpawn[]
  chunkX: number
  chunkY: number
  hotspots: WorldRegionHotspotRef[]
}): TiledObjectLike[] {
  const existing = resolveTiledObjects(input.map, input.objects)
  const npcFallback = fallbackNpcSpawnObjects({
    map: input.map,
    existing,
    spawns: input.fallbackSpawns,
    chunkX: input.chunkX,
    chunkY: input.chunkY,
  })
  const withNpcs = [...existing, ...npcFallback]
  const markerFallback = fallbackHotspotMarkerObjects({
    map: input.map,
    existing: withNpcs,
    hotspots: input.hotspots,
  })
  return [...withNpcs, ...markerFallback]
}
