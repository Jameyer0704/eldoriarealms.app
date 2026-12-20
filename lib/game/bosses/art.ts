/** Lyra cartoon boss art paths (public/assets/cartoon/bosses/). */

export type BossArtSlug = "vane" | "malcor" | "korr" | "sola" | "sylphira" | "vespera"

export type BossArtVariant =
  | "keyart"
  | "keyart-mobile"
  | "sprite"
  | "phase2"
  | "attack"

const BASE = "/assets/cartoon/bosses"

export function bossArtPath(slug: BossArtSlug, variant: BossArtVariant): string {
  return `${BASE}/boss-${slug}-${variant}.webp`
}

/** Mobile stage backdrop at 390×844 (batch-07). */
export function bossKeyartMobilePath(slug: BossArtSlug): string {
  return bossArtPath(slug, "keyart-mobile")
}

/**
 * Battle sprite: attack wind-up while telegraphing, phase-2 pose from phase 2+,
 * otherwise base sprite.
 */
export function resolveBossSpritePath(
  slug: BossArtSlug,
  phase: 1 | 2 | 3,
  telegraphActive: boolean,
): string {
  if (telegraphActive) return bossArtPath(slug, "attack")
  if (phase >= 2) return bossArtPath(slug, "phase2")
  return bossArtPath(slug, "sprite")
}

/** Graceful degradation when a sprite file is missing (e.g. interim Sola art). */
export function bossSpriteFallbackChain(
  slug: BossArtSlug,
  phase: 1 | 2 | 3,
  telegraphActive: boolean,
): string[] {
  const primary = resolveBossSpritePath(slug, phase, telegraphActive)
  const uniq = new Set<string>([primary])
  if (telegraphActive) {
    uniq.add(bossArtPath(slug, "attack"))
    uniq.add(bossArtPath(slug, "phase2"))
  }
  if (phase >= 2) {
    uniq.add(bossArtPath(slug, "phase2"))
  }
  uniq.add(bossArtPath(slug, "sprite"))
  return [...uniq]
}