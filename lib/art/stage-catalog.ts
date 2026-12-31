/** Shipped Scene Stage art. Paths here are committed WebP files; resolvers never invent a URL. */

export const STAGE_PAINTED_LOCATION_ROOT = "/images/eldoria/locations"
export const STAGE_PAINTED_PORTRAIT_ROOT = "/images/eldoria/portraits"
export const STAGE_CARTOON_PORTRAIT_ROOT = "/assets/cartoon/portraits"
export const STAGE_ENEMY_ROOT = "/assets/cartoon/bosses"

export const STAGE_LOCATION_SLUGS = [
  "harbor-docks",
  "lantern-and-lark",
  "moon-garden",
  "tide-observatory",
  "salt-market",
  "maren-manor",
  "moonpetal-grove",
  "salt-archive",
] as const

export type StageLocationSlug = (typeof STAGE_LOCATION_SLUGS)[number]

export const STAGE_FALLBACK_LOCATION: StageLocationSlug = "harbor-docks"

/** Painted plates that actually ship, keyed by slug then lighting bucket. */
export const STAGE_PAINTED_PLATES: Record<
  StageLocationSlug,
  { day: string; dusk?: string; night: string }
> = {
  "harbor-docks": {
    day: `${STAGE_PAINTED_LOCATION_ROOT}/location-harbor-docks-day.webp`,
    dusk: `${STAGE_PAINTED_LOCATION_ROOT}/location-harbor-docks-dusk.webp`,
    night: `${STAGE_PAINTED_LOCATION_ROOT}/location-harbor-docks-night.webp`,
  },
  "lantern-and-lark": {
    day: `${STAGE_PAINTED_LOCATION_ROOT}/location-lantern-and-lark-day.webp`,
    night: `${STAGE_PAINTED_LOCATION_ROOT}/location-lantern-and-lark-night.webp`,
  },
  "moon-garden": {
    day: `${STAGE_PAINTED_LOCATION_ROOT}/location-moon-garden-day.webp`,
    night: `${STAGE_PAINTED_LOCATION_ROOT}/location-moon-garden-night.webp`,
  },
  "tide-observatory": {
    day: `${STAGE_PAINTED_LOCATION_ROOT}/location-tide-observatory-day.webp`,
    night: `${STAGE_PAINTED_LOCATION_ROOT}/location-tide-observatory-night.webp`,
  },
  "salt-market": {
    day: `${STAGE_PAINTED_LOCATION_ROOT}/location-salt-market-day.webp`,
    night: `${STAGE_PAINTED_LOCATION_ROOT}/location-salt-market-night.webp`,
  },
  "maren-manor": {
    day: `${STAGE_PAINTED_LOCATION_ROOT}/location-maren-manor-day.webp`,
    night: `${STAGE_PAINTED_LOCATION_ROOT}/location-maren-manor-night.webp`,
  },
  "moonpetal-grove": {
    day: `${STAGE_PAINTED_LOCATION_ROOT}/location-moonpetal-grove-day.webp`,
    night: `${STAGE_PAINTED_LOCATION_ROOT}/location-moonpetal-grove-night.webp`,
  },
  "salt-archive": {
    day: `${STAGE_PAINTED_LOCATION_ROOT}/location-salt-archive-day.webp`,
    night: `${STAGE_PAINTED_LOCATION_ROOT}/location-salt-archive-night.webp`,
  },
}

export const STAGE_LOCATION_LABELS: Record<StageLocationSlug, string> = {
  "harbor-docks": "Harbor Docks",
  "lantern-and-lark": "Lantern & Lark",
  "moon-garden": "Moon Garden",
  "tide-observatory": "Tide Observatory",
  "salt-market": "Salt Market",
  "maren-manor": "Maren Manor",
  "moonpetal-grove": "Moonpetal Grove",
  "salt-archive": "Salt Archive",
}

/** Unknown or unpainted rooms reuse a nearby shipped plate so the stage never 404s. */
export const STAGE_LOCATION_ALIASES: Record<string, StageLocationSlug> = {
  "lantern-bridge": "harbor-docks",
  "loc-lantern-bridge": "harbor-docks",
  rivervale: "moonpetal-grove",
  "harbor-vaults": "harbor-docks",
  "ysras-cove": "harbor-docks",
  "nerissa-reef-shrine": "tide-observatory",
  "starting-village": "harbor-docks",
  "harbor-estuary": "harbor-docks",
  "lantern-lark": "lantern-and-lark",
  "privy-gallery": "salt-archive",
  "privy-vault": "salt-archive",
}

export const STAGE_PAINTED_PORTRAIT_SLUGS = [
  "cael-maren",
  "daren-coalhand",
  "isyra-vale",
  "kael-thornmantle",
  "lyra-moonwhisper",
  "mara",
  "miri",
  "orren-vale",
  "seraphine-dumont",
  "theron-ashvein",
  "ysra-venn",
] as const

export const STAGE_CARTOON_PORTRAIT_SLUGS = [
  "brenna-kestrel",
  "cael-maren",
  "calista-moreau",
  "cassian-valen",
  "corvus-sterling",
  "freya-stonehelm",
  "garrick-vance",
  "ignis-ashborn",
  "malakai-dusk",
  "miri",
  "nerissa-solis",
  "orren-vale",
  "rowan-belladonna",
  "sable-marr",
  "sylva-nightbloom",
  "tomas-redfern",
  "torin-skaldsson",
  "ysra-venn",
  "zephyr-thorne",
] as const

export const STAGE_PORTRAIT_MOODS = ["neutral", "warm", "guarded", "hurt"] as const

export const STAGE_ENEMY_SLUGS = [
  "korr",
  "malcor",
  "sola",
  "sylphira",
  "vane",
  "vespera",
] as const

export const STAGE_WATER_LOCATIONS = new Set<StageLocationSlug>([
  "harbor-docks",
  "tide-observatory",
  "maren-manor",
  "salt-market",
])

export const STAGE_LANTERN_LOCATIONS = new Set<StageLocationSlug>([
  "harbor-docks",
  "lantern-and-lark",
  "salt-market",
  "salt-archive",
  "maren-manor",
  "tide-observatory",
])

export function paintedPlatePath(
  slug: StageLocationSlug,
  variant: "day" | "dusk" | "night",
): string {
  const plates = STAGE_PAINTED_PLATES[slug]
  if (variant === "dusk" && plates.dusk) return plates.dusk
  if (variant === "night") return plates.night
  if (variant === "dusk") return plates.day
  return plates.day
}

export function paintedPortraitPath(slug: string): string {
  return `${STAGE_PAINTED_PORTRAIT_ROOT}/portrait-${slug}-neutral.webp`
}

export function cartoonPortraitPath(slug: string, mood: string): string {
  return `${STAGE_CARTOON_PORTRAIT_ROOT}/portrait-${slug}-${mood}.webp`
}

export function enemyPortraitPath(slug: string, mobile = false): string {
  const suffix = mobile ? "-mobile" : ""
  return `${STAGE_ENEMY_ROOT}/boss-${slug}-keyart${suffix}.webp`
}

export function allStageArtPaths(): string[] {
  const paths: string[] = []
  for (const slug of STAGE_LOCATION_SLUGS) {
    const plates = STAGE_PAINTED_PLATES[slug]
    paths.push(plates.day, plates.night)
    if (plates.dusk) paths.push(plates.dusk)
  }
  for (const slug of STAGE_PAINTED_PORTRAIT_SLUGS) {
    paths.push(paintedPortraitPath(slug))
  }
  for (const slug of STAGE_CARTOON_PORTRAIT_SLUGS) {
    for (const mood of STAGE_PORTRAIT_MOODS) {
      paths.push(cartoonPortraitPath(slug, mood))
    }
  }
  for (const slug of STAGE_ENEMY_SLUGS) {
    paths.push(enemyPortraitPath(slug, false), enemyPortraitPath(slug, true))
  }
  return paths
}
