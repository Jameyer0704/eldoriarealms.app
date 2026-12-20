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
  "mara",
  "kael-thornmantle",
  "seraphine-dumont",
  "theron-ashvein",
  "lyra-moonwhisper",
  "daren-coalhand",
  "isyra-vale",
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
  return boardCartoonPortraitPath(npcIdOrSlug, mood) ?? eldoriaPortraitPath(npcIdOrSlug, mood)
}