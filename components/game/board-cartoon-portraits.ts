import { isBlockedSpeakerName } from "@/lib/game/speaker-guard"
import {
  eldoriaPortraitPath,
  portraitSlugForNpc,
  type PortraitMood,
} from "@/lib/art/eldoria-plates"

const CARTOON_PORTRAIT_ROOT = "/assets/cartoon/portraits"

/** Romance leads + harbor mains shipped in §10.1c / §10.1h (cartoon repo path). */
const CARTOON_PORTRAIT_SLUGS = new Set([
  "brenna-kestrel",
  "sable-marr",
  "ysra-venn",
  "orren-vale",
  "miri",
  "cael-maren",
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

// These actors have a painted neutral image, with no cartoon variants.
const PAINTED_ONLY = new Set([
  "mara",
  "kael-thornmantle",
  "seraphine-dumont",
  "theron-ashvein",
  "lyra-moonwhisper",
  "daren-coalhand",
  "isyra-vale",
])

const portraitSlugs = [...CARTOON_PORTRAIT_SLUGS, ...PAINTED_ONLY]

// Narration often attributes dialogue by first name only. Resolve unique
// matches before requesting a portrait that would go through the 404 chain.
export function portraitSlugForSpeaker(slug: string): string {
  if (slug.includes("-") || portraitSlugs.includes(slug)) return slug
  const matches = portraitSlugs.filter((name) => name.startsWith(`${slug}-`))
  return matches.length === 1 ? matches[0]! : slug
}

export function hasOnlyPaintedPortrait(slug: string) {
  return PAINTED_ONLY.has(slug)
}

export function boardCartoonPortraitPath(
  npcIdOrSlug: string,
  mood: PortraitMood = "neutral",
): string | null {
  const slug = portraitSlugForNpc(npcIdOrSlug)
  if (!CARTOON_PORTRAIT_SLUGS.has(slug)) return null
  return `${CARTOON_PORTRAIT_ROOT}/portrait-${slug}-${mood}.webp`
}

/** Prefer Lyra cartoon portrait when shipped; otherwise painted neutral plate. */
export function boardPortraitSrc(
  npcIdOrSlug: string,
  mood: PortraitMood = "neutral",
): string {
  if (isBlockedSpeakerName(npcIdOrSlug) || isBlockedSpeakerName(portraitSlugForNpc(npcIdOrSlug))) return ""
  const slug = portraitSlugForSpeaker(portraitSlugForNpc(npcIdOrSlug.toLowerCase()))
  return boardCartoonPortraitPath(slug, mood) ?? eldoriaPortraitPath(slug, "neutral")
}

/** Play chrome should not request a portrait URL that is not on disk. */
export function shippedBoardPortraitSrc(
  npcIdOrSlug: string,
  mood: PortraitMood = "neutral",
): string {
  const src = boardPortraitSrc(npcIdOrSlug, mood)
  if (!src) return ""
  const slug = portraitSlugForSpeaker(portraitSlugForNpc(npcIdOrSlug.toLowerCase()))
  if (CARTOON_PORTRAIT_SLUGS.has(slug) || PAINTED_ONLY.has(slug)) return src
  return ""
}