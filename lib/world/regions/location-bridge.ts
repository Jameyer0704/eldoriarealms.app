import { aliasLocationId, canonicalLocationId } from "@/lib/game/location-id"
import type { LocationId } from "@/lib/game/locations"
import type { RegionId } from "@/lib/world/regions/types"

/** Harbor starter locations → Harbor Estuary hub (aligned with `lib/game/locations.ts` art keys). */
const HARBOR_LOCATION_IDS: readonly LocationId[] = [
  "loc_harbor_docks",
  "loc_lantern_lark",
  "loc_moon_garden",
  "loc_tide_observatory",
  "loc_salt_market",
  "loc_maren_manor",
  "loc_moonpetal_grove",
  "loc_salt_archive",
] as const

const RIVERVALE_LOCATION_IDS = new Set([
  "loc-rivervale",
  "loc-lantern-bridge",
  "loc-tarnished-flagon",
  "loc-cider-cellar",
  "loc-rivervale-quays",
  "loc-rivervale-priory",
  "loc-hesk-orchard",
])

const harborSet = new Set<string>(HARBOR_LOCATION_IDS)

export function regionIdForGameLocation(locationId: string): RegionId {
  const alias = aliasLocationId(locationId)
  const canonical = canonicalLocationId(locationId)
  if ((alias && harborSet.has(alias)) || harborSet.has(locationId)) return "harbor_estuary"
  if (canonical && RIVERVALE_LOCATION_IDS.has(canonical)) return "rivervale"
  const hay = locationId.toLowerCase()
  if (hay.includes("rivervale") || hay.includes("lantern-bridge") || hay.includes("lantern_bridge")) {
    return "rivervale"
  }
  if (hay.includes("llerivalen") || hay.includes("court")) return "llerivalen"
  if (hay.includes("silvergale") || hay.includes("starfall")) return "silvergale"
  if (hay.includes("frosthold") || hay.includes("blackmere")) return "frosthold"
  if (hay.includes("emberforge") || hay.includes("ironspire")) return "emberforge"
  if (hay.includes("silkwood") || hay.includes("whisperwood")) return "silkwood"
  if (hay.includes("ashbound") || hay.includes("cinderwatch")) return "ashbound_marches"
  // Unknown locations are not the Harbor docks player spawn. 2D play resolves
  // a valid tile through lib/world2d/spawn. Classic travel still needs a region
  // id; keep harbor_estuary as the deterministic catalog fallback.
  return "harbor_estuary"
}

export function harborStarterLocationIds(): readonly LocationId[] {
  return HARBOR_LOCATION_IDS
}
