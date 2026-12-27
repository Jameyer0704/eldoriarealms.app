export {
  WORLD_REGION_IDS,
  SLICE_WORLD_REGION_IDS,
  type WorldRegionId,
  type SliceWorldRegionId,
  type WorldRegionRecord,
  type LoadedWorldRegionMap,
  type WorldRegionTransitionPlan,
  type WorldTint,
  type WorldRegionSaveState,
  type WorldEncounterRequest,
  type WorldRegionHooks,
} from "@/lib/world2d/regions/types"

export {
  WORLD_REGIONS,
  WORLD_REGION_MAP_BASE,
  isWorldRegionId,
  normalizeWorldRegionId,
  getWorldRegion,
  worldRegionMapUrl,
  listWorldRegions,
  regionsAreConnected,
} from "@/lib/world2d/regions/registry"

export {
  validateWorldRegionMap,
  assertWorldRegionMap,
  REQUIRED_TILE_LAYERS,
  type MapValidationIssue,
} from "@/lib/world2d/regions/validate"

export {
  pickRandomValidSpawn,
  fallbackSpawn,
  validSpawnPoints,
  isWalkableSpawn,
} from "@/lib/world2d/regions/spawn"

export {
  loadWorldRegion,
  parseWorldRegionMap,
  resolveRegionSpawn,
  clearWorldRegionCache,
  rememberWorldRegion,
  defaultRegionMapFetcher,
  type RegionMapFetcher,
} from "@/lib/world2d/regions/loader"

export {
  planWorldRegionTransition,
  streamWorldRegion,
  WORLD_REGION_FADE_MS,
  type StreamWorldRegionResult,
} from "@/lib/world2d/regions/transition"

export { instantFadeAdapter, type RegionFadeAdapter } from "@/lib/world2d/regions/fade"

export {
  registerWorldRegionHooks,
  getWorldRegionHooks,
  clearWorldRegionHooks,
  requestWorldItemPickup,
  readWorldRegionSave,
  writeWorldRegionSave,
  requestWorldEncounter,
} from "@/lib/world2d/regions/hooks"

export { rollWorldEvent, dispatchWorldEvent, type WorldEventRoll } from "@/lib/world2d/regions/events"

export {
  WORLD_REGION_VISUALS,
  worldRegionVisual,
  type WorldRegionVisual,
} from "@/lib/world2d/regions/visuals"
