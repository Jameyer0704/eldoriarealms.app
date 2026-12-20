import type { LocationId } from "@/lib/game/locations"
import type { WorldClock } from "@/lib/game/world-clock"
import type { RegionId } from "@/lib/world/regions/types"

export type TravelTurnCost = 0 | 1 | 2 | 3

export type MapNodeState =
  | "undiscovered"
  | "rumored"
  | "discovered"
  | "locked"
  | "current"
  /** Hidden exits/nodes are omitted from the map model entirely. */

export interface RegionMapNode {
  id: LocationId | RegionId
  kind: "location" | "region_hub"
  name: string
  label: string
  regionId: RegionId
  x: number
  y: number
  state: MapNodeState
  visits: number
  lockedReason?: string
}

export interface RegionMapEdge {
  from: string
  to: string
  label: string
  travelTurns: TravelTurnCost
  locked: boolean
  lockedReason?: string
  hidden: boolean
}

export interface RegionMapModel {
  regionId: RegionId
  title: string
  nodes: RegionMapNode[]
  edges: RegionMapEdge[]
  currentId: string
}

export interface PlaceVisitRecord {
  visits: number
  lastTurn?: number
  memory?: string
}

export interface ExploreTravelWorldState {
  currentLocationId: LocationId
  discoveredLocationIds: ReadonlySet<LocationId>
  placeVisits: ReadonlyMap<LocationId, PlaceVisitRecord>
  questFlags: ReadonlySet<string>
  clock: WorldClock
  /** Travel-clock ticks toward the next time bucket (see `TURNS_PER_CLOCK_STEP`). */
  travelTicks: number
  reachedRegions: ReadonlySet<RegionId>
}

export interface TravelBlockers {
  inCombat?: boolean
  pendingRoll?: boolean
  streaming?: boolean
  draftUnsent?: boolean
  paused?: boolean
}

export type TravelMode = "walk" | "fast"

export interface TravelRequest {
  from: LocationId
  to: LocationId
  mode: TravelMode
  blockers?: TravelBlockers
}

export interface TravelSuccess {
  ok: true
  to: LocationId
  mode: TravelMode
  /** Story turns spent (walk: at most 1; fast: 0). */
  storyTurns: 0 | 1
  /** Travel-clock turns applied (sum of edge costs; fast travel uses path sum). */
  travelClockTurns: number
  clock: WorldClock
  travelTicks: number
  discoveredLocationIds: LocationId[]
  placeVisits: Map<LocationId, PlaceVisitRecord>
  reachedRegions: RegionId[]
  statusLine: string
  fastTravelConfirmation?: string
  skippedTravelEvent: boolean
}

export type TravelResult =
  | TravelSuccess
  | { ok: false; refused: string }

export interface WorldRegionMapNode {
  id: RegionId
  name: string
  x: number
  y: number
  state: "undiscovered" | "rumored" | "discovered" | "locked" | "current"
  lockedReason?: string
}