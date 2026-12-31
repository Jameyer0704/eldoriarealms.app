import type { Exit, LocationDef, LocationId } from "@/lib/game/locations"
import { GRAPH_LOCATIONS, LOCATIONS, locationById, resolveLocationId } from "@/lib/game/locations"
import { hasQuestFlag, isExitRevealed } from "@/lib/game/location-presence"
import { conditionsForLocation, evaluateCondition } from "@/lib/game/explore/conditions"
import type {
  ExploreTravelWorldState,
  MapNodeState,
  RegionMapEdge,
  RegionMapModel,
  RegionMapNode,
  TravelTurnCost,
  WorldRegionMapNode,
} from "@/lib/game/explore/travel-types"
import { sameLocationId } from "@/lib/game/location-id"
import { lockedTravelMessage } from "@/lib/game/explore/travel-lock-message"
import { regionIdForGameLocation } from "@/lib/world/regions/location-bridge"
import { REGION_CATALOG, regionById } from "@/lib/world/regions/catalog"
import { isRegionUnlocked } from "@/lib/world/regions/gating"
import {
  REGION_TRAVEL_ROUTES,
  canTravelRoute,
} from "@/lib/world/regions/travel-graph"
import type { RegionGateContext } from "@/lib/world/regions/types"
import type { RegionId } from "@/lib/world/regions/types"

/** Amendment: exits may cost 1–3 travel-clock turns; authored `locations.ts` uses 0|1 until content adds overrides. */
const EXIT_TURN_OVERRIDES: Partial<Record<string, TravelTurnCost>> = {}

export function exitKey(from: LocationId, to: LocationId): string {
  return `${from}->${to}`
}

export function exitTravelTurns(from: LocationId, exit: Exit): TravelTurnCost {
  const override = EXIT_TURN_OVERRIDES[exitKey(from, exit.to)]
  if (override !== undefined) return override
  return exit.turns === 0 ? 0 : 1
}

const HARBOR_LAYOUT: Partial<
  Record<LocationId, { x: number; y: number; label: string }>
> = {
  loc_harbor_docks: { x: 0.18, y: 0.68, label: "Harbor Docks" },
  loc_lantern_lark: { x: 0.15, y: 0.21, label: "Lantern & Lark" },
  loc_tide_observatory: { x: 0.52, y: 0.33, label: "Observatory" },
  loc_moon_garden: { x: 0.82, y: 0.63, label: "Moon Garden" },
  loc_salt_market: { x: 0.08, y: 0.45, label: "Salt Market" },
  loc_maren_manor: { x: 0.72, y: 0.22, label: "Maren Manor" },
  loc_moonpetal_grove: { x: 0.62, y: 0.82, label: "Moonpetal Grove" },
  loc_salt_archive: { x: 0.38, y: 0.78, label: "Salt Archive" },
  loc_harbor_vaults: { x: 0.3, y: 0.5, label: "Harbor Vaults" },
  loc_ysras_cove: { x: 0.84, y: 0.42, label: "Ysra's Cove" },
  loc_nerissa_reef_shrine: { x: 0.49, y: 0.6, label: "Reef Shrine Cove" },
  loc_lantern_bridge: { x: 0.5, y: 0.08, label: "Lantern Bridge" },
}

const RIVERVALE_LAYOUT: Partial<
  Record<LocationId, { x: number; y: number; label: string }>
> = {
  loc_lantern_bridge: { x: 0.5, y: 0.42, label: "Lantern Bridge" },
  loc_tarnished_flagon: { x: 0.28, y: 0.58, label: "Tarnished Flagon" },
  loc_cider_cellar: { x: 0.22, y: 0.78, label: "Cider Cellar" },
  loc_rivervale_quays: { x: 0.72, y: 0.62, label: "Rivervale Quays" },
  loc_rivervale_priory: { x: 0.5, y: 0.18, label: "Priory" },
  loc_hesk_orchard: { x: 0.78, y: 0.28, label: "Hesk Orchard" },
  loc_harbor_docks: { x: 0.5, y: 0.88, label: "Harbor Docks" },
}

function mapExitVisibility(memory: Record<string, unknown> | null) {
  const ctx = conditionsForLocation(null, memory, false)
  return (exit: Exit) =>
    isExitRevealed(exit, ctx) ||
    Boolean(exit.alsoRevealWhen && evaluateCondition(exit.alsoRevealWhen, ctx))
}

function locationsInRegion(regionId: RegionId): LocationDef[] {
  const locs = GRAPH_LOCATIONS.filter((loc) => regionIdForGameLocation(loc.id) === regionId)
  if (regionId === "harbor_estuary") {
    const bridge = GRAPH_LOCATIONS.find((loc) => loc.id === "loc_lantern_bridge")
    return bridge ? [...locs, bridge] : locs
  }
  if (regionId === "rivervale") {
    const docks = LOCATIONS.find((loc) => loc.id === "loc_harbor_docks")
    return docks ? [...locs, docks] : locs
  }
  return locs
}

function layoutFor(regionId: RegionId, locId: LocationId) {
  if (regionId === "rivervale") return RIVERVALE_LAYOUT[locId]
  return HARBOR_LAYOUT[locId]
}

function discoveredSet(state: ExploreTravelWorldState): Set<LocationId> {
  const set = new Set(state.discoveredLocationIds)
  set.add(state.currentLocationId)
  return set
}

function adjacentDiscovered(
  locId: LocationId,
  state: ExploreTravelWorldState,
  revealed: ReadonlySet<Exit>,
): boolean {
  const discovered = discoveredSet(state)
  const loc = locationById(locId)
  for (const exit of loc.exits) {
    if (!revealed.has(exit)) continue
    if (discovered.has(exit.to)) return true
  }
  for (const other of GRAPH_LOCATIONS) {
    for (const exit of other.exits) {
      if (exit.to !== locId) continue
      if (!revealed.has(exit)) continue
      if (discovered.has(other.id)) return true
    }
  }
  return false
}

function nodeState(
  locId: LocationId,
  state: ExploreTravelWorldState,
  revealed: ReadonlySet<Exit>,
): MapNodeState {
  if (sameLocationId(locId, state.currentLocationId) || locId === state.currentLocationId) return "current"
  const visits = state.placeVisits.get(locId)?.visits ?? 0
  if (state.discoveredLocationIds.has(locId) || visits > 0) return "discovered"
  if (adjacentDiscovered(locId, state, revealed)) return "rumored"
  return "undiscovered"
}

function lockedReasonForExit(
  exit: Exit,
  memory: Record<string, unknown> | null,
): string | undefined {
  if (!exit.lockedUntil) return undefined
  if (hasQuestFlag(memory, exit.lockedUntil)) return undefined
  return lockedTravelMessage(exit.to, exit.lockedUntil)
}

export function buildRegionMapModel(
  regionId: RegionId,
  state: ExploreTravelWorldState,
  memory: Record<string, unknown> | null = null,
): RegionMapModel {
  const region = regionById(regionId)
  const title = region ? `Around ${region.hubLabel}` : `Around ${regionId}`
  const locs = locationsInRegion(regionId)
  const exits = locs.flatMap((loc) => loc.exits)
  const revealed = new Set(exits.filter(mapExitVisibility(memory)))
  // An always-open return door must not reveal a secret room from the outside.
  const visible = locs.filter((loc) => {
    if (sameLocationId(loc.id, state.currentLocationId) || loc.id === state.currentLocationId) return true
    const entrances = exits.filter((exit) => exit.to === loc.id)
    return !entrances.length || entrances.some((exit) => revealed.has(exit))
  })
  const nodes: RegionMapNode[] = []
  const edges: RegionMapEdge[] = []

  for (const loc of visible) {
    const layout = layoutFor(regionId, loc.id)
    if (!layout && (regionId === "harbor_estuary" || regionId === "rivervale")) continue
    const visits = state.placeVisits.get(loc.id)?.visits ?? 0
    nodes.push({
      id: loc.id,
      kind: "location",
      name: loc.name,
      label: layout?.label ?? loc.name,
      regionId,
      x: layout?.x ?? 0.5,
      y: layout?.y ?? 0.5,
      state: nodeState(loc.id, state, revealed),
      visits,
    })
  }

  if (nodes.length === 0 && region) {
    nodes.push({
      id: regionId,
      kind: "region_hub",
      name: region.name,
      label: region.hubLabel,
      regionId,
      x: 0.5,
      y: 0.5,
      state: state.reachedRegions.has(regionId) ? "discovered" : "rumored",
      visits: state.reachedRegions.has(regionId) ? 1 : 0,
    })
  }

  for (const loc of visible) {
    for (const exit of loc.exits) {
      if (!revealed.has(exit)) continue
      const locked = !!exit.lockedUntil && !hasQuestFlag(memory, exit.lockedUntil)
      edges.push({
        from: loc.id,
        to: exit.to,
        label: exit.label,
        travelTurns: exitTravelTurns(loc.id, exit),
        locked,
        lockedReason: lockedReasonForExit(exit, memory),
        hidden: false,
      })
    }
  }

  return {
    regionId,
    title,
    nodes,
    edges,
    currentId: state.currentLocationId,
  }
}

export function buildWorldRegionMap(
  state: ExploreTravelWorldState,
  ctx: RegionGateContext,
): WorldRegionMapNode[] {
  const currentRegion = regionIdForGameLocation(state.currentLocationId)
  const reached = new Set(state.reachedRegions)
  reached.add(currentRegion)

  const WORLD_LAYOUT: Record<RegionId, { x: number; y: number }> = {
    harbor_estuary: { x: 0.49, y: 0.83 },
    rivervale: { x: 0.49, y: 0.24 },
    llerivalen: { x: 0.48, y: 0.53 },
    silvergale: { x: 0.15, y: 0.46 },
    frosthold: { x: 0.2, y: 0.17 },
    emberforge: { x: 0.74, y: 0.18 },
    silkwood: { x: 0.18, y: 0.76 },
    ashbound_marches: { x: 0.83, y: 0.63 },
  }

  return REGION_CATALOG.map((def) => {
    const layout = WORLD_LAYOUT[def.id]
    let nodeState: WorldRegionMapNode["state"] = "undiscovered"
    if (def.id === currentRegion) nodeState = "current"
    else if (reached.has(def.id)) nodeState = "discovered"
    else if (reachableRegionsFrom(currentRegion, ctx).includes(def.id)) nodeState = "rumored"

    let lockedReason: string | undefined
    if (!isRegionUnlocked(def.id, ctx) && def.id !== currentRegion && nodeState !== "current") {
      if (nodeState === "rumored" || nodeState === "undiscovered") {
        nodeState = "locked"
        lockedReason = "The road is not open yet"
      }
    }

    return {
      id: def.id,
      name: def.name,
      x: layout.x,
      y: layout.y,
      state: nodeState,
      lockedReason,
    }
  })
}

function reachableRegionsFrom(from: RegionId, ctx: RegionGateContext): RegionId[] {
  return REGION_TRAVEL_ROUTES.filter((r) => r.from === from)
    .filter((r) => canTravelRoute(r, ctx).ok)
    .map((r) => r.to)
}

function graphLocationId(id: LocationId): LocationId {
  return (resolveLocationId(id) ?? id) as LocationId
}

export function neighbors(
  from: LocationId,
  memory: Record<string, unknown> | null,
): Array<{ to: LocationId; exit: Exit; travelTurns: TravelTurnCost }> {
  const loc = locationById(from)
  const origin = loc.id
  const out: Array<{ to: LocationId; exit: Exit; travelTurns: TravelTurnCost }> = []
  for (const exit of loc.exits.filter(mapExitVisibility(memory))) {
    out.push({ to: exit.to, exit, travelTurns: exitTravelTurns(origin, exit) })
  }
  return out
}

/** BFS shortest path using revealed, unlocked edges only. */
export function shortestTravelPath(
  from: LocationId,
  to: LocationId,
  memory: Record<string, unknown> | null,
): { path: LocationId[]; costs: TravelTurnCost[] } | null {
  const start = graphLocationId(from)
  const goal = graphLocationId(to)
  if (sameLocationId(start, goal) || start === goal) return { path: [start], costs: [] }
  const queue: LocationId[] = [start]
  const prev = new Map<LocationId, { from: LocationId; cost: TravelTurnCost }>()
  const seen = new Set<LocationId>([start])

  while (queue.length) {
    const id = queue.shift()!
    for (const edge of neighbors(id, memory)) {
      if (edge.exit.lockedUntil && !hasQuestFlag(memory, edge.exit.lockedUntil)) continue
      if (seen.has(edge.to)) continue
      seen.add(edge.to)
      prev.set(edge.to, { from: id, cost: edge.travelTurns })
      if (edge.to === goal) {
        const path: LocationId[] = [goal]
        const costs: TravelTurnCost[] = []
        let cur: LocationId | undefined = goal
        while (cur && cur !== start) {
          const step = prev.get(cur)
          if (!step) break
          costs.unshift(step.cost)
          path.unshift(step.from)
          cur = step.from
        }
        return { path, costs }
      }
      queue.push(edge.to)
    }
  }
  return null
}
