import type { ExploreScene } from "@/lib/game/explore/schema"
import type { World2dSliceRegionId } from "@/lib/world2d/types"

/**
 * Thin adapter for the travel-stream helper at `@/lib/game/location-id`.
 * Canonical ids are hyphenated (`loc-harbor-docks`); underscore ids are aliases.
 *
 * Integration: replace the fallback implementations below with
 * `export { canonicalLocationId, aliasLocationId, sameLocationId, lookupByLocationId } from "@/lib/game/location-id"`.
 * Do not add a second canonicalizer outside `lib/world2d`.
 */

const LOC_PREFIX = /^loc[-_]/i

export function canonicalLocationId(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined
  const trimmed = raw.trim()
  if (!trimmed || !LOC_PREFIX.test(trimmed)) return undefined
  return trimmed.toLowerCase().replaceAll("_", "-")
}

export function aliasLocationId(raw: string | null | undefined): string | undefined {
  const canonical = canonicalLocationId(raw)
  return canonical ? canonical.replaceAll("-", "_") : undefined
}

export function sameLocationId(a: string | null | undefined, b: string | null | undefined): boolean {
  const left = canonicalLocationId(a)
  const right = canonicalLocationId(b)
  return Boolean(left && right && left === right)
}

export function lookupByLocationId<T>(
  table: Record<string, T> | undefined,
  id: string | null | undefined,
): T | undefined {
  if (!table || !id) return undefined
  if (table[id] !== undefined) return table[id]
  const canonical = canonicalLocationId(id)
  if (canonical && table[canonical] !== undefined) return table[canonical]
  const alias = aliasLocationId(id)
  if (alias && table[alias] !== undefined) return table[alias]
  return undefined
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
  const id = canonicalLocationId(locationId)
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
  const direct = lookupByLocationId(pack, locationId)
  if (direct) return direct
  return Object.values(pack).find((scene) => sameLocationId(scene.locationId, locationId))
}

/** Index pack scenes by hyphenated id so hub lookups match region JSON. */
export function indexExploreScenesByCanonicalId(
  pack: Record<string, ExploreScene>,
): Map<string, ExploreScene> {
  const map = new Map<string, ExploreScene>()
  for (const [key, scene] of Object.entries(pack)) {
    const keyId = canonicalLocationId(key)
    const sceneId = canonicalLocationId(scene.locationId)
    if (keyId) map.set(keyId, scene)
    if (sceneId) map.set(sceneId, scene)
  }
  return map
}
