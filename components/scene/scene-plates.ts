import type { LocationPlateVariant } from "@/components/scene/scene-types"
import {
  hiddenHarborLayers,
  locationPlateVariant,
  locationSlugForId,
  normalizeTimeOfDay,
  type TimeOfDay,
} from "@/lib/art/eldoria-plates"
import type { SceneLayerSet } from "@/components/scene/scene-types"

const CARTOON_LOCATIONS_ROOT = "/assets/cartoon/locations"

/** §10.1f ships dusk plates for harbor-docks only; other slugs reuse day for dusk buckets. */
const SLUGS_WITH_DUSK_PLATE = new Set(["harbor-docks"])

/** Night plates that are actually on disk. A missing night file uses the day plate. */
const SLUGS_WITH_NIGHT_PLATE = new Set([
  "harbor-docks",
  "lantern-and-lark",
  "maren-manor",
  "moon-garden",
  "moonpetal-grove",
  "salt-archive",
  "salt-market",
  "tide-observatory",
])

export const CARTOON_LOCATION_SLUGS = [
  "harbor-docks",
  "lantern-and-lark",
  "moon-garden",
  "tide-observatory",
  "salt-market",
  "maren-manor",
  "moonpetal-grove",
  "salt-archive",
] as const

const SHIPPED_DAY_PLATES = new Set<string>(CARTOON_LOCATION_SLUGS)

export function cartoonPlateFileName(
  locationSlug: string,
  variant: LocationPlateVariant,
  mobile: boolean,
): string {
  const base = `location-${locationSlug}-${variant}`
  return mobile ? `${base}-mobile.webp` : `${base}.webp`
}

export function effectiveCartoonPlateVariant(
  locationSlug: string,
  variant: LocationPlateVariant,
): LocationPlateVariant {
  if (variant === "dusk" && !SLUGS_WITH_DUSK_PLATE.has(locationSlug)) return "day"
  if (variant === "night" && !SLUGS_WITH_NIGHT_PLATE.has(locationSlug)) return "day"
  return variant
}

export function cartoonLocationPlateUrl(
  locationSlug: string,
  variant: LocationPlateVariant,
  mobile = false,
): string {
  const hidden = hiddenHarborLayers(locationSlug, variant, mobile)
  if (hidden) return hidden.bg
  const fileVariant = effectiveCartoonPlateVariant(locationSlug, variant)
  const slug = SHIPPED_DAY_PLATES.has(locationSlug) ? locationSlug : "harbor-docks"
  const shippedVariant = SHIPPED_DAY_PLATES.has(locationSlug) ? fileVariant : "day"
  return `${CARTOON_LOCATIONS_ROOT}/${cartoonPlateFileName(slug, shippedVariant, mobile)}`
}

export function cartoonPlateVariantForLocation(
  locationIdOrSlug: string,
  time: TimeOfDay | string,
): LocationPlateVariant {
  const slug = locationSlugForId(locationIdOrSlug)
  const id = locationIdOrSlug.startsWith("loc_")
    ? locationIdOrSlug
    : `loc_${slug.replaceAll("-", "_")}`
  const bucket = typeof time === "string" ? normalizeTimeOfDay(time) : time
  return locationPlateVariant(id, bucket)
}

/** Default layers: full plate as bg until parallax mid/fg WebPs land in `layers/`. */
export function defaultCartoonLayers(
  locationSlug: string,
  variant: LocationPlateVariant,
  mobile: boolean,
): SceneLayerSet {
  const hidden = hiddenHarborLayers(locationSlug, variant, mobile)
  if (hidden) return hidden
  const plate = cartoonLocationPlateUrl(locationSlug, variant, mobile)
  return { bg: plate, mid: null, fg: null }
}

export function resolveSceneLayers(
  locationSlug: string,
  variant: LocationPlateVariant,
  mobile: boolean,
  override?: SceneLayerSet,
): SceneLayerSet {
  if (override) return override
  return defaultCartoonLayers(locationSlug, variant, mobile)
}
