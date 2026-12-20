import type { ExploreScene } from "@/lib/game/explore/schema"
import { loadWorldRegion } from "@/lib/world2d/map-builder"
import type { LoadedWorldRegion, WorldRegionJson, World2dSliceRegionId } from "@/lib/world2d/types"

import harborEstuaryJson from "@/public/world/regions/harbor_estuary.json"
import rivervaleJson from "@/public/world/regions/rivervale.json"

const REGION_JSON: Record<World2dSliceRegionId, WorldRegionJson> = {
  harbor_estuary: harborEstuaryJson as WorldRegionJson,
  rivervale: rivervaleJson as WorldRegionJson,
}

export function getRegionJson(regionId: World2dSliceRegionId): WorldRegionJson {
  return REGION_JSON[regionId]
}

export function loadSliceRegion(
  regionId: World2dSliceRegionId,
  scenesByLocationId: Map<string, ExploreScene>,
): LoadedWorldRegion {
  return loadWorldRegion(getRegionJson(regionId), scenesByLocationId)
}

export function buildSceneMapFromPack(pack: Record<string, ExploreScene>): Map<string, ExploreScene> {
  const map = new Map<string, ExploreScene>()
  for (const scene of Object.values(pack)) {
    map.set(scene.locationId, scene)
  }
  return map
}