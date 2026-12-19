export type {
  RegionClimate,
  RegionDefinition,
  RegionGateContext,
  RegionId,
  RegionTimeOfDayEffect,
  RegionUnlock,
  RealmRegionId,
  RomanceTrope,
  TravelRoute,
} from "@/lib/world/regions/types"
export { REALM_REGION_IDS } from "@/lib/world/regions/types"
export { REGION_CATALOG, allRegionIds, regionById } from "@/lib/world/regions/catalog"
export {
  REGION_TRAVEL_ROUTES,
  canTravelRoute,
  reachableRegions,
  routesFromRegion,
  travelRoute,
} from "@/lib/world/regions/travel-graph"
export { evaluateRegionUnlock, isRegionUnlocked } from "@/lib/world/regions/gating"
export {
  REGION_TIME_EFFECTS,
  extraTravelTurnsForDeparture,
  regionAtmosphereForTime,
  timeOfDayEffect,
} from "@/lib/world/regions/time-of-day"
export {
  harborStarterLocationIds,
  regionIdForGameLocation,
} from "@/lib/world/regions/location-bridge"