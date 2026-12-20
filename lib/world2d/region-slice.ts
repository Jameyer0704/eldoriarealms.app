import type { World2dSliceRegionId } from "@/lib/world2d/types"

export const WORLD2D_SLICE_REGIONS: readonly World2dSliceRegionId[] = [
  "harbor_estuary",
  "rivervale",
] as const

const sliceSet = new Set<string>(WORLD2D_SLICE_REGIONS)

export function isWorld2dSliceRegion(regionId: string): regionId is World2dSliceRegionId {
  return sliceSet.has(regionId)
}

export const REGION_HUB_EXPLORE_LOCATION: Record<World2dSliceRegionId, string> = {
  harbor_estuary: "loc-harbor-docks",
  rivervale: "loc-lantern-bridge",
}

export const REGION_HUB_ENGINE_LOCATION: Record<World2dSliceRegionId, string> = {
  harbor_estuary: "loc_harbor_docks",
  rivervale: "loc-lantern-bridge",
}

export function exploreIdToEngineId(exploreLocationId: string): string {
  return exploreLocationId.replace(/-/g, "_")
}