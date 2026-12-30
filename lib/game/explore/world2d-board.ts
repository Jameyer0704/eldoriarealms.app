import type { ExploreScene } from "@/lib/game/explore/schema"
import { resolveLocationId, type LocationId } from "@/lib/game/locations"
import { regionIdForGameLocation } from "@/lib/world/regions/location-bridge"
import { isWorld2dSliceRegion } from "@/lib/world2d/region-slice"
import { regionMapUrl } from "@/lib/world2d/tile-manifest"
import type { World2dSliceRegionId } from "@/lib/world2d/types"

type Memory = Record<string, unknown> | null | undefined

function rec(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

export type World2dBoard = {
  regionId: World2dSliceRegionId | null
  scene: ExploreScene | undefined
  fallbackLocation: string | null
}

const warned = new Set<string>()

/** Display-only 2D board selection. Never writes to story memory or player rows. */
export function resolveWorld2dBoard(
  memory: unknown,
  currentLocation: string,
  exploreLocationId: LocationId | undefined,
  scenes: Record<string, ExploreScene> | undefined,
): World2dBoard {
  const m = rec(memory)
  const direct = exploreLocationId ? regionIdForGameLocation(exploreLocationId) : null
  const directRegion = direct && isWorld2dSliceRegion(direct) ? direct : null
  const normal: World2dBoard = {
    regionId: directRegion,
    scene: exploreLocationId ? scenes?.[exploreLocationId] : undefined,
    fallbackLocation: null,
  }

  const scoped = Boolean(m?.starterScenarioId || m?.customWorld)
  const tideglass = Boolean(m?.tideglass || m?.startRegion)
  if (!m || !scoped || tideglass) return normal
  // Only games created with this behavior get the fallback; older saves keep their board.
  if (m.harborBoardFallback !== true) return normal

  const scene = rec(m.scene)
  const world = rec(m.world)
  const narrative =
    (typeof scene?.where === "string" && scene.where) ||
    (typeof world?.currentLocationId === "string" && world.currentLocationId) ||
    currentLocation

  const flags = m.questFlags
  const unlocked = Array.isArray(flags)
    ? flags.includes("chapter_2_complete")
    : Boolean(rec(flags)?.chapter_2_complete)
  // The two starter settings named "Rivervale — ..." begin before chapter 2.
  // Show the lock-free Harbor region until the authored Rivervale lock opens.
  const lockedStarterRivervale =
    !unlocked && /^\s*(?:the\s+)?rivervale\s*[—–-]\s*\S/i.test(narrative)

  // Memory hydration supplies Harbor docks when the narrative place is unknown.
  // That is still a fallback, so report it as one.
  const hydratedFallback =
    exploreLocationId === "loc_harbor_docks" &&
    Boolean(narrative) &&
    !resolveLocationId(narrative)
  if (directRegion && !lockedStarterRivervale && !hydratedFallback) return normal

  const harbor = scenes?.loc_harbor_docks
  if (!harbor || !regionMapUrl("harbor_estuary")) return normal
  return {
    regionId: "harbor_estuary",
    scene: harbor,
    fallbackLocation: narrative || "unknown location",
  }
}

export function warnWorld2dBoardFallback(location: string | null): void {
  if (!location || process.env.NODE_ENV === "production" || warned.has(location)) return
  warned.add(location)
  console.warn(`[world2d] No available 2D start region for "${location}"; showing Harbor Estuary. The narrative location is unchanged.`)
}
