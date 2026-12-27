import type { WorldRegionId, WorldRegionRecord } from "@/lib/world2d/regions/types"
import { WORLD_REGION_IDS } from "@/lib/world2d/regions/types"

export const WORLD_REGION_MAP_BASE = "/game/maps"

export const WORLD_REGIONS: Record<WorldRegionId, WorldRegionRecord> = {
  rivervale: {
    id: "rivervale",
    name: "Rivervale",
    mapUrl: `${WORLD_REGION_MAP_BASE}/rivervale.tmj`,
    defaultSpawn: "default",
    connections: ["whisperwood", "harbor_estuary", "saltcrypt"],
    slice: true,
  },
  whisperwood: {
    id: "whisperwood",
    name: "Whisperwood",
    mapUrl: `${WORLD_REGION_MAP_BASE}/whisperwood.tmj`,
    defaultSpawn: "default",
    connections: ["rivervale", "harbor_estuary"],
    slice: true,
  },
  harbor_estuary: {
    id: "harbor_estuary",
    name: "Harbor Docks",
    mapUrl: `${WORLD_REGION_MAP_BASE}/harbor_estuary.tmj`,
    defaultSpawn: "default",
    connections: ["rivervale", "whisperwood"],
    slice: false,
  },
  saltcrypt: {
    id: "saltcrypt",
    name: "Saltcrypt",
    mapUrl: `${WORLD_REGION_MAP_BASE}/saltcrypt.tmj`,
    defaultSpawn: "default",
    connections: ["rivervale"],
    slice: false,
  },
}

export function isWorldRegionId(value: string): value is WorldRegionId {
  return (WORLD_REGION_IDS as readonly string[]).includes(value)
}

export function normalizeWorldRegionId(raw: string): string {
  return raw
    .trim()
    .replace(/\\/g, "/")
    .split("/")
    .pop()!
    .replace(/\.tmj$/i, "")
}

export function getWorldRegion(regionId: string): WorldRegionRecord | null {
  const id = normalizeWorldRegionId(regionId)
  if (!isWorldRegionId(id)) return null
  return WORLD_REGIONS[id]
}

/** Map URL for a registered world region. Unknown ids return undefined. */
export function worldRegionMapUrl(regionId: string): string | undefined {
  return getWorldRegion(regionId)?.mapUrl
}

export function listWorldRegions(options?: { sliceOnly?: boolean }): WorldRegionRecord[] {
  const all = WORLD_REGION_IDS.map((id) => WORLD_REGIONS[id])
  if (options?.sliceOnly) return all.filter((region) => region.slice)
  return all
}

export function regionsAreConnected(fromId: string, toId: string): boolean {
  const from = getWorldRegion(fromId)
  const to = normalizeWorldRegionId(toId)
  if (!from || !isWorldRegionId(to)) return false
  return from.connections.includes(to)
}
