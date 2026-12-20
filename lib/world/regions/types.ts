import type { TimeOfDay } from "@/lib/game/world-clock"

export const REALM_REGION_IDS = [
  "rivervale",
  "llerivalen",
  "silvergale",
  "frosthold",
  "emberforge",
  "silkwood",
  "ashbound_marches",
] as const

export type RealmRegionId = (typeof REALM_REGION_IDS)[number]

export type RegionId = "harbor_estuary" | RealmRegionId

export type RegionClimate =
  | "maritime_estuary"
  | "river_valley"
  | "court_marble"
  | "moon_silver"
  | "alpine_frost"
  | "volcanic_forge"
  | "fae_forest"
  | "border_waste"

export type RomanceTrope =
  | "tide_vow_gateway"
  | "secret_bridge_lovers"
  | "masked_court_intrigue"
  | "ancient_vow_grove"
  | "honor_scar_oath"
  | "passion_and_grudge"
  | "story_price_paths"
  | "mercenary_desperation"

export type RegionUnlock =
  | { type: "always" }
  | { type: "quest_flag"; flag: string }
  | { type: "any_quest_flags"; flags: readonly string[] }
  | { type: "region_reached"; regionId: RegionId }
  | { type: "and"; all: readonly RegionUnlock[] }
  | { type: "or"; any: readonly RegionUnlock[] }

export interface RegionDefinition {
  id: RegionId
  name: string
  hubLabel: string
  storyAct: 1 | 2 | 3 | 4
  batchOrder: number
  climate: RegionClimate
  mood: string
  sensoryPalette: readonly string[]
  culturePolitics: string
  romanceTrope: RomanceTrope
  hollowCrownTie: string
  keyNpcNames: readonly string[]
  unlock: RegionUnlock
}

export interface TravelRoute {
  from: RegionId
  to: RegionId
  label: string
  /** In-game travel turns (feature 7). */
  turns: 0 | 1 | 2
  /** Destination must be unlocked to use this route. */
  requiresUnlock?: boolean
}

export interface RegionTimeOfDayEffect {
  regionId: RegionId
  time: TimeOfDay
  atmosphereClause: string
  /** Extra travel turns when leaving at this time (e.g. Silkwood at dusk). */
  extraTravelTurns?: 0 | 1
}

export interface RegionGateContext {
  questFlags: ReadonlySet<string> | readonly string[]
  reachedRegions: ReadonlySet<RegionId> | readonly RegionId[]
}