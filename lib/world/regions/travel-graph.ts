import { regionById } from "@/lib/world/regions/catalog"
import { isRegionUnlocked } from "@/lib/world/regions/gating"
import type { RegionGateContext, RegionId, TravelRoute } from "@/lib/world/regions/types"

/** Canonical overland / river routes following `world-bible.md` §8 order. */
export const REGION_TRAVEL_ROUTES: readonly TravelRoute[] = [
  { from: "harbor_estuary", to: "rivervale", label: "Sail upriver to Rivervale", turns: 1 },
  { from: "rivervale", to: "harbor_estuary", label: "Return downstream to the estuary", turns: 1 },
  { from: "rivervale", to: "llerivalen", label: "Ride inland toward Llerivalen", turns: 1, requiresUnlock: true },
  { from: "llerivalen", to: "rivervale", label: "Descend to Rivervale", turns: 1 },
  { from: "llerivalen", to: "silvergale", label: "Cross to Silvergale groves", turns: 1, requiresUnlock: true },
  { from: "silvergale", to: "llerivalen", label: "Return to the capital roads", turns: 1 },
  { from: "silvergale", to: "frosthold", label: "March north to Frosthold", turns: 2, requiresUnlock: true },
  { from: "frosthold", to: "silvergale", label: "South through the passes", turns: 2 },
  { from: "frosthold", to: "emberforge", label: "Descend the Emberforge Road", turns: 1, requiresUnlock: true },
  { from: "emberforge", to: "frosthold", label: "Climb back to the northern ridge", turns: 1 },
  { from: "emberforge", to: "silkwood", label: "Caravan west into Silkwood", turns: 1, requiresUnlock: true },
  { from: "silkwood", to: "emberforge", label: "Leave the shifting canopy", turns: 1 },
  { from: "silkwood", to: "ashbound_marches", label: "March to the Ashbound border", turns: 1, requiresUnlock: true },
  { from: "ashbound_marches", to: "silkwood", label: "Withdraw from the war line", turns: 1 },
] as const

export function routesFromRegion(from: RegionId): TravelRoute[] {
  return REGION_TRAVEL_ROUTES.filter((r) => r.from === from)
}

export function travelRoute(from: RegionId, to: RegionId): TravelRoute | undefined {
  return REGION_TRAVEL_ROUTES.find((r) => r.from === from && r.to === to)
}

export function canTravelRoute(
  route: TravelRoute,
  ctx: RegionGateContext,
): { ok: true; turns: 0 | 1 | 2 } | { ok: false; reason: "destination_locked" | "unknown_route" } {
  if (!regionById(route.to)) return { ok: false, reason: "unknown_route" }
  if (route.requiresUnlock && !isRegionUnlocked(route.to, ctx)) {
    return { ok: false, reason: "destination_locked" }
  }
  return { ok: true, turns: route.turns }
}

export function reachableRegions(from: RegionId, ctx: RegionGateContext): RegionId[] {
  return routesFromRegion(from)
    .filter((r) => canTravelRoute(r, ctx).ok)
    .map((r) => r.to)
}