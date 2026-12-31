import { isBlockedSpeakerName } from "@/lib/game/speaker-guard"

/** Static Eldoria location plates and NPC portrait paths (committed WebP under public/images/eldoria). */

export type TimeOfDay = "dawn" | "morning" | "afternoon" | "dusk" | "night"

export type PortraitMood = "neutral" | "warm" | "guarded" | "hurt"

export type LocationPlateVariant = "day" | "dusk" | "night"

const LOCATION_SLUG_BY_ID: Record<string, string> = {
  loc_harbor_docks: "harbor-docks",
  loc_lantern_lark: "lantern-and-lark",
  loc_moon_garden: "moon-garden",
  loc_tide_observatory: "tide-observatory",
  loc_salt_market: "salt-market",
  loc_maren_manor: "maren-manor",
  loc_moonpetal_grove: "moonpetal-grove",
  loc_salt_archive: "salt-archive",
}

/** Portrait file slugs for shipped neutral plates (kebab-case from display names). */
const PORTRAIT_SLUG_BY_NPC_ID: Record<string, string> = {
  kael_rivervale: "kael-thornmantle",
  sera_llerivalen: "seraphine-dumont",
  theron_frosthold: "theron-ashvein",
  lyra_silvergale: "lyra-moonwhisper",
  daren_ember: "daren-coalhand",
  isyra_veil: "isyra-vale",
  ysra_venn: "ysra-venn",
  orren_vale: "orren-vale",
  miri_lark: "miri",
  cael_maren: "cael-maren",
  mara_bell: "mara",
  // Scenario companion rows and the default squire have no portrait files of
  // their own. Point them at the shipped art for the character they represent.
  scenario_sunken_court: "seraphine-dumont",
  "scenario_sunken-court": "seraphine-dumont",
  "scenario-sunken-court": "seraphine-dumont",
  companion_squire: "miri",
  "companion-squire": "miri",
  // 13 canon cast ids whose shipped cartoon slug differs (LVEA-15)
  calista_vane: "calista-moreau",
  voss_valen: "cassian-valen",
  corvus_ash: "corvus-sterling",
  freya_iron: "freya-stonehelm",
  garrick_ash: "garrick-vance",
  ignis_khor: "ignis-ashborn",
  malakai_veil: "malakai-dusk",
  nerissa_tide: "nerissa-solis",
  rowan_silk: "rowan-belladonna",
  sylva_thorn: "sylva-nightbloom",
  tomas_briar: "tomas-redfern",
  torin_frost: "torin-skaldsson",
  zephyr_quill: "zephyr-thorne",
}

export const ELDORIA_STATIC_PLATE_PATHS = [
  "/images/eldoria/hero/hero-eldoria-title-desktop.webp",
  "/images/eldoria/hero/hero-eldoria-title-mobile.webp",
  "/images/eldoria/locations/location-harbor-docks-day.webp",
  "/images/eldoria/locations/location-harbor-docks-dusk.webp",
  "/images/eldoria/locations/location-harbor-docks-night.webp",
  "/images/eldoria/locations/location-lantern-and-lark-day.webp",
  "/images/eldoria/locations/location-lantern-and-lark-night.webp",
  "/images/eldoria/locations/location-moon-garden-day.webp",
  "/images/eldoria/locations/location-moon-garden-night.webp",
  "/images/eldoria/locations/location-tide-observatory-day.webp",
  "/images/eldoria/locations/location-tide-observatory-night.webp",
  "/images/eldoria/locations/location-salt-market-day.webp",
  "/images/eldoria/locations/location-salt-market-night.webp",
  "/images/eldoria/locations/location-maren-manor-day.webp",
  "/images/eldoria/locations/location-maren-manor-night.webp",
  "/images/eldoria/locations/location-moonpetal-grove-day.webp",
  "/images/eldoria/locations/location-moonpetal-grove-night.webp",
  "/images/eldoria/locations/location-salt-archive-day.webp",
  "/images/eldoria/locations/location-salt-archive-night.webp",
  "/images/eldoria/portraits/portrait-ysra-venn-neutral.webp",
  "/images/eldoria/portraits/portrait-orren-vale-neutral.webp",
  "/images/eldoria/portraits/portrait-miri-neutral.webp",
  "/images/eldoria/portraits/portrait-cael-maren-neutral.webp",
  "/images/eldoria/portraits/portrait-mara-neutral.webp",
  "/images/eldoria/portraits/portrait-kael-thornmantle-neutral.webp",
  "/images/eldoria/portraits/portrait-seraphine-dumont-neutral.webp",
  "/images/eldoria/portraits/portrait-theron-ashvein-neutral.webp",
  "/images/eldoria/portraits/portrait-lyra-moonwhisper-neutral.webp",
  "/images/eldoria/portraits/portrait-daren-coalhand-neutral.webp",
  "/images/eldoria/portraits/portrait-isyra-vale-neutral.webp",
] as const

export function normalizeTimeOfDay(raw: string): TimeOfDay {
  const key = raw.trim().toLowerCase()
  if (key === "evening") return "dusk"
  if (key === "midnight") return "night"
  if (key === "day") return "morning"
  if (
    key === "dawn" ||
    key === "morning" ||
    key === "afternoon" ||
    key === "dusk" ||
    key === "night"
  ) {
    return key
  }
  return "afternoon"
}

export function locationSlugForId(locationId: string): string {
  if (LOCATION_SLUG_BY_ID[locationId]) return LOCATION_SLUG_BY_ID[locationId]
  if (locationId.startsWith("loc_")) {
    return locationId.slice(4).replaceAll("_", "-")
  }
  return locationId.replaceAll("_", "-")
}

/** Only Harbor Docks and the Vaults ship dedicated dusk art in the story view. */
export function locationPlateVariant(
  locationId: string,
  time: TimeOfDay,
): LocationPlateVariant {
  if (time === "dawn" || time === "morning" || time === "afternoon") return "day"
  if (time === "dusk" && (locationId === "loc_harbor_docks" || locationId === "loc_harbor_vaults")) return "dusk"
  return "night"
}

/** These rooms ship Explore layers only. The story view reuses the same artwork. */
export function hiddenHarborLayers(slug: string, variant: LocationPlateVariant, mobile: boolean) {
  const root = "/images/eldoria/cartoon/explore"
  let stem: string
  if (slug === "harbor-vaults") stem = `${root}/dungeons/location-harbor-vaults-${variant}`
  else if (slug === "ysras-cove" || slug === "nerissa-reef-shrine") stem = `${root}/templates/scene-template-wild`
  else return
  const suffix = mobile ? "-mobile.webp" : ".webp"
  return { bg: `${stem}-mid${suffix}`, mid: null, fg: `${stem}-fg${suffix}` }
}

const SHIPPED_LOCATION_PLATE_SLUGS = new Set([
  "harbor-docks",
  "lantern-and-lark",
  "maren-manor",
  "moon-garden",
  "moonpetal-grove",
  "salt-archive",
  "salt-market",
  "tide-observatory",
])

const CARTOON_ONLY_PORTRAIT_SLUGS = new Set([
  "brenna-kestrel",
  "sable-marr",
  "nerissa-solis",
  "tomas-redfern",
  "cassian-valen",
  "calista-moreau",
  "zephyr-thorne",
  "corvus-sterling",
  "freya-stonehelm",
  "torin-skaldsson",
  "ignis-ashborn",
  "malakai-dusk",
  "rowan-belladonna",
  "sylva-nightbloom",
  "garrick-vance",
])

export function eldoriaLocationPlatePath(
  locationId: string,
  time: TimeOfDay | string,
): string {
  const bucket = typeof time === "string" ? normalizeTimeOfDay(time) : time
  const rawSlug = locationSlugForId(locationId)
  const variant = locationPlateVariant(locationId, bucket)
  const hidden = hiddenHarborLayers(rawSlug, variant, false)?.bg
  if (hidden) return hidden
  const slug = SHIPPED_LOCATION_PLATE_SLUGS.has(rawSlug) ? rawSlug : "harbor-docks"
  const safeVariant = slug === "harbor-docks" ? variant : variant === "dusk" ? "night" : variant
  return `/images/eldoria/locations/location-${slug}-${safeVariant}.webp`
}

export function portraitSlugForNpc(npcSlugOrId: string): string {
  if (PORTRAIT_SLUG_BY_NPC_ID[npcSlugOrId]) return PORTRAIT_SLUG_BY_NPC_ID[npcSlugOrId]
  const underscored = npcSlugOrId.replaceAll("-", "_")
  if (PORTRAIT_SLUG_BY_NPC_ID[underscored]) return PORTRAIT_SLUG_BY_NPC_ID[underscored]
  const slugified = npcSlugOrId
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  if (PORTRAIT_SLUG_BY_NPC_ID[slugified]) return PORTRAIT_SLUG_BY_NPC_ID[slugified]
  const slugUnderscored = slugified.replaceAll("-", "_")
  if (PORTRAIT_SLUG_BY_NPC_ID[slugUnderscored]) return PORTRAIT_SLUG_BY_NPC_ID[slugUnderscored]
  if (npcSlugOrId.includes("-") && !/\s/.test(npcSlugOrId)) return npcSlugOrId
  return slugified || npcSlugOrId.replaceAll("_", "-")
}

export function eldoriaPortraitPath(
  npcSlug: string,
  mood: PortraitMood = "neutral",
): string {
  const slug = portraitSlugForNpc(npcSlug)
  if (isBlockedSpeakerName(npcSlug) || isBlockedSpeakerName(slug)) return ""
  if (CARTOON_ONLY_PORTRAIT_SLUGS.has(slug)) {
    return `/assets/cartoon/portraits/portrait-${slug}-${mood}.webp`
  }
  return `/images/eldoria/portraits/portrait-${slug}-${mood}.webp`
}

export function eldoriaHeroPlatePath(variant: "desktop" | "mobile"): string {
  return `/images/eldoria/hero/hero-eldoria-title-${variant}.webp`
}
