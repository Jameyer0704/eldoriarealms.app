import type { LocationPlateVariant } from "@/components/scene/scene-types"
import {
  cartoonLocationPlateUrl,
  effectiveCartoonPlateVariant,
} from "@/components/scene/scene-plates"
import {
  exploreLayerSrc,
  explorePlateTime,
  type ExploreLayerSlot,
  type ExplorePlateTime,
} from "@/lib/game/explore/scene-layer-paths"
import { locationSlugForId, normalizeTimeOfDay, type TimeOfDay } from "@/lib/art/eldoria-plates"

const PARALLAX_LOCATION_SLUGS = new Set(["harbor-docks"])

export type ParallaxLayerUrls = {
  sky: string
  mid: string
  fg: string
}

export function locationSlugFromLabel(labelOrId: string): string {
  return locationSlugForId(labelOrId)
}

export function plateVariantForTime(time: TimeOfDay | string): LocationPlateVariant {
  const bucket = typeof time === "string" ? normalizeTimeOfDay(time) : time
  if (bucket === "dusk") return "dusk"
  if (bucket === "night") return "night"
  return "day"
}

export function locationPlateUrl(
  locationSlug: string,
  time: TimeOfDay | string,
  mobile: boolean,
): string {
  const variant = effectiveCartoonPlateVariant(
    locationSlug,
    plateVariantForTime(time),
  )
  return cartoonLocationPlateUrl(locationSlug, variant, mobile)
}

function layerStem(locationSlug: string, time: ExplorePlateTime, slot: ExploreLayerSlot): string {
  return `location-${locationSlug}-${time}-${slot}`
}

/** §10.1i parallax layers (Harbor Docks); other slugs use the flat plate only. */
export function parallaxLayersForLocation(
  locationSlug: string,
  time: TimeOfDay | string,
  mobile: boolean,
): ParallaxLayerUrls | null {
  if (!PARALLAX_LOCATION_SLUGS.has(locationSlug)) return null
  const plateTime = explorePlateTime(time)
  return {
    sky: exploreLayerSrc(layerStem(locationSlug, plateTime, "sky"), mobile),
    mid: exploreLayerSrc(layerStem(locationSlug, plateTime, "mid"), mobile),
    fg: exploreLayerSrc(layerStem(locationSlug, plateTime, "fg"), mobile),
  }
}