import {
  eldoriaPortraitPath,
  portraitSlugForNpc,
  type PortraitMood,
} from "@/lib/art/eldoria-plates"
import { isBlockedSpeakerName } from "@/lib/game/speaker-guard"

const CARTOON_PORTRAIT_ROOT = "/assets/cartoon/portraits"

/** Romance leads + harbor mains shipped in §10.1c / §10.1h (cartoon repo path). */
const CARTOON_PORTRAIT_SLUGS = new Set([
  "brenna-kestrel",
  "sable-marr",
  "ysra-venn",
  "orren-vale",
  "miri",
  "cael-maren",
  // mara + 6 of the romance leads have no cartoon files; the board uses their painted neutrals (LVEA-15)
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
  if (isBlockedSpeakerName(npcIdOrSlug) || isBlockedSpeakerName(portraitSlugForNpc(npcIdOrSlug))) return ""
  const cartoon = boardCartoonPortraitPath(npcIdOrSlug, mood)
  if (cartoon) return cartoon
  // Painted plates ship neutral only, so the fallback always uses the neutral plate.
  return eldoriaPortraitPath(npcIdOrSlug, "neutral")
}
