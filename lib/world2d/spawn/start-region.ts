import { hashSeed, mulberry32 } from "@/lib/world2d/spawn/rng"
import type { World2dSliceRegionId } from "@/lib/world2d/types"

export const SLICE_START_REGIONS = ["harbor_estuary", "rivervale"] as const
export type SliceStartRegionId = (typeof SLICE_START_REGIONS)[number]

export type SliceStartRegionSelection = {
  regionId: World2dSliceRegionId
  locationId: "loc_harbor_docks" | "loc_rivervale_quays"
  label: "Harbor Docks" | "Rivervale Quays"
}

/**
 * Deterministic seeded pick between Harbor and Rivervale for new solo slice games.
 * Separate from encounter RNG (uses its own "slice-start-region:" domain prefix).
 */
export function pickSliceStartRegion(seed: string | number): SliceStartRegionSelection {
  const rng = mulberry32(hashSeed(`slice-start-region:${seed}`))
  const regionId: SliceStartRegionId = rng() < 0.5 ? "harbor_estuary" : "rivervale"
  if (regionId === "rivervale") {
    return {
      regionId: "rivervale",
      locationId: "loc_rivervale_quays",
      label: "Rivervale Quays",
    }
  }
  return {
    regionId: "harbor_estuary",
    locationId: "loc_harbor_docks",
    label: "Harbor Docks",
  }
}
