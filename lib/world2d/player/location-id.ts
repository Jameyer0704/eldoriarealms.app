import type { ExploreScene } from "@/lib/game/explore/schema"
import type { World2dSliceRegionId } from "@/lib/world2d/types"

/** Canonical explore ids are hyphenated (`loc-harbor-docks`). Underscore aliases still resolve. */
export function canonicalExploreLocationId(locationId: string): string {
  return locationId.trim().replaceAll("_", "-")
}

export function underscoreExploreLocationId(locationId: string): string {
  return canonicalExploreLocationId(locationId).replaceAll("-", "_")
}

const RIVERVALE_LOCATION_IDS = new Set([
  "loc-lantern-bridge",
  "loc-lantern-path",
  "loc-rivervale-quays",
  "loc-rivervale-priory",
  "loc-tarnished-flagon",
])

const HARBOR_LOCATION_IDS = new Set([
  "loc-harbor-docks",
  "loc-lantern-lark",
  "loc-moon-garden",
  "loc-tide-observatory",
  "loc-salt-market",
  "loc-maren-manor",
  "loc-moonpetal-grove",
  "loc-salt-archive",
  "loc-harbor-vaults",
  "loc-ysras-cove",
  "loc-nerissa-reef-shrine",
])

/** Slice map for a game/explore location. Lantern Bridge is Rivervale, not Harbor. */
export function sliceRegionIdForExploreLocation(locationId: string): World2dSliceRegionId | null {
  const id = canonicalExploreLocationId(locationId)
  if (!id) return null
  if (RIVERVALE_LOCATION_IDS.has(id) || id.includes("rivervale") || id.includes("lantern-bridge")) {
    return "rivervale"
  }
  if (HARBOR_LOCATION_IDS.has(id) || id.includes("harbor")) return "harbor_estuary"
  return null
}

export function lookupExploreScene(
  pack: Record<string, ExploreScene>,
  locationId: string,
): ExploreScene | undefined {
  const canon = canonicalExploreLocationId(locationId)
  const alias = underscoreExploreLocationId(locationId)
  const direct = pack[locationId] ?? pack[canon] ?? pack[alias]
  if (direct) return direct
  return Object.values(pack).find((scene) => canonicalExploreLocationId(scene.locationId) === canon)
}

/** Index pack scenes by hyphenated id so hub lookups match region JSON. */
export function indexExploreScenesByCanonicalId(
  pack: Record<string, ExploreScene>,
): Map<string, ExploreScene> {
  const map = new Map<string, ExploreScene>()
  for (const [key, scene] of Object.entries(pack)) {
    map.set(canonicalExploreLocationId(key), scene)
    map.set(canonicalExploreLocationId(scene.locationId), scene)
  }
  return map
}
