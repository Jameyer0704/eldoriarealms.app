import type { WalkDirection } from "@/lib/world2d/constants"
import type { RegionId } from "@/lib/world/regions/types"

export type World2dSliceRegionId = "harbor_estuary" | "rivervale"

export type World2dFacing = WalkDirection

export type World2dPersistedPosition = {
  regionId: World2dSliceRegionId
  tileX: number
  tileY: number
  facing?: World2dFacing
}

export type WorldRegionChunk = {
  locationId: string
  chunkX: number
  chunkY: number
}

export type WorldRegionSpawn = {
  tileX: number
  tileY: number
}

export type WorldRegionWarp = {
  id: string
  tileX: number
  tileY: number
  toRegionId: World2dSliceRegionId
  toSpawnKey: string
  turns: 0 | 1
  label: string
  /** Explore exit hotspot id for go_through when leaving hub scene */
  exitHotspotId?: string
  travelToLocationId?: string
}

export type WorldRegionHotspotRef = {
  hotspotId: string
  locationId: string
  tileX: number
  tileY: number
  standTileX: number
  standTileY: number
}

export type WorldRegionTrigger = {
  id: string
  tileX: number
  tileY: number
  questId?: string
  stepId?: string
  flag?: string
}

/** Designer §6 region document (shipped under public/world/regions/). */
export type WorldRegionJson = {
  schema: 1
  regionId: World2dSliceRegionId
  tileSize: number
  width: number
  height: number
  hubLocationId: string
  chunks: WorldRegionChunk[]
  spawns: Record<string, WorldRegionSpawn>
  warps: WorldRegionWarp[]
  hotspots: WorldRegionHotspotRef[]
  triggers: WorldRegionTrigger[]
}

export type CollisionGrid = {
  cols: number
  rows: number
  walkable: boolean[][]
}

export type LoadedWorldRegion = WorldRegionJson & {
  collision: CollisionGrid
}

export function sliceRegionFromCatalog(regionId: RegionId): World2dSliceRegionId | null {
  if (regionId === "harbor_estuary" || regionId === "rivervale") return regionId
  return null
}