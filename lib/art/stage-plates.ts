import {
  locationSlugForId,
  normalizeTimeOfDay,
  type LocationPlateVariant,
  type TimeOfDay,
} from "@/lib/art/eldoria-plates"
import {
  STAGE_FALLBACK_LOCATION,
  STAGE_LANTERN_LOCATIONS,
  STAGE_LOCATION_ALIASES,
  STAGE_LOCATION_LABELS,
  STAGE_LOCATION_SLUGS,
  STAGE_PAINTED_PLATES,
  STAGE_WATER_LOCATIONS,
  paintedPlatePath,
  type StageLocationSlug,
} from "@/lib/art/stage-catalog"

export type StageWeather = "clear" | "rain"

export type StagePlateResolution = {
  requestedId: string
  slug: StageLocationSlug
  label: string
  timeOfDay: TimeOfDay
  variant: LocationPlateVariant
  weather: StageWeather
  src: string
  fallback: boolean
  duskGrade: boolean
  nightGrade: boolean
  dawnGrade: boolean
  rain: boolean
  lantern: boolean
  water: boolean
}

const SHIPPED = new Set<string>(STAGE_LOCATION_SLUGS)

export function normalizeStageWeather(raw: string | null | undefined): StageWeather {
  const key = (raw ?? "clear").trim().toLowerCase()
  if (key === "rain" || key === "storm" || key === "rainy" || key === "drizzle") return "rain"
  return "clear"
}

export function resolveStageLocationSlug(locationId: string): {
  slug: StageLocationSlug
  fallback: boolean
} {
  const raw = locationSlugForId(locationId.trim() || STAGE_FALLBACK_LOCATION)
  if (SHIPPED.has(raw)) return { slug: raw as StageLocationSlug, fallback: false }
  const aliased = STAGE_LOCATION_ALIASES[raw]
  if (aliased) return { slug: aliased, fallback: true }
  return { slug: STAGE_FALLBACK_LOCATION, fallback: true }
}

export function stagePlateVariant(time: TimeOfDay): LocationPlateVariant {
  if (time === "dawn" || time === "morning" || time === "afternoon") return "day"
  if (time === "dusk") return "dusk"
  return "night"
}

export function resolveStagePlate(
  locationId: string,
  timeOfDay: TimeOfDay | string = "afternoon",
  weather: StageWeather | string = "clear",
): StagePlateResolution {
  const time = typeof timeOfDay === "string" ? normalizeTimeOfDay(timeOfDay) : timeOfDay
  const climate = typeof weather === "string" ? normalizeStageWeather(weather) : weather
  const { slug, fallback } = resolveStageLocationSlug(locationId)
  const variant = stagePlateVariant(time)
  const plates = STAGE_PAINTED_PLATES[slug]
  const src = paintedPlatePath(slug, variant)
  const duskGrade = variant === "dusk" && !plates.dusk
  const nightGrade = variant === "night" && climate === "rain"
  const dawnGrade = time === "dawn"
  const lantern =
    STAGE_LANTERN_LOCATIONS.has(slug) && (variant === "dusk" || variant === "night" || climate === "rain")
  const water = STAGE_WATER_LOCATIONS.has(slug)

  return {
    requestedId: locationId,
    slug,
    label: STAGE_LOCATION_LABELS[slug],
    timeOfDay: time,
    variant,
    weather: climate,
    src,
    fallback,
    duskGrade,
    nightGrade,
    dawnGrade,
    rain: climate === "rain",
    lantern,
    water,
  }
}

export function stagePlateExistsOnCatalog(src: string): boolean {
  for (const slug of STAGE_LOCATION_SLUGS) {
    const plates = STAGE_PAINTED_PLATES[slug]
    if (src === plates.day || src === plates.night || src === plates.dusk) return true
  }
  return false
}
