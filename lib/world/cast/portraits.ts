import { resolveCastNpcId } from "@/lib/world/cast/content-ids"
import { castLeadById } from "@/lib/world/cast/leads"

/** Portrait moods per art-direction.md §9 / §10.1h (`portrait-{slug}-{mood}.webp`). */
export const PORTRAIT_MOODS = ["neutral", "warm", "guarded", "hurt"] as const
export type PortraitMood = (typeof PORTRAIT_MOODS)[number]

/**
 * Asset slug overrides when canon id or content id does not match the portrait filename.
 * Lyra uses `lyra-moonwhisper`; Miri uses `miri` (not miri-lark).
 */
export const PORTRAIT_SLUG_BY_CANON_ID: Record<string, string> = {
  ysra_venn: "ysra-venn",
  orren_vale: "orren-vale",
  miri_lark: "miri",
  cael_maren: "cael-maren",
  kael_rivervale: "kael-thornmantle",
  sera_llerivalen: "seraphine-dumont",
  theron_frosthold: "theron-ashvein",
  lyra_silvergale: "lyra-moonwhisper",
  daren_ember: "daren-coalhand",
  isyra_veil: "isyra-vale",
  nerissa_tide: "nerissa-solis",
  tomas_briar: "tomas-redfern",
  voss_valen: "cassian-valen",
  calista_vane: "calista-moreau",
  zephyr_quill: "zephyr-thorne",
  corvus_ash: "corvus-sterling",
  freya_iron: "freya-stonehelm",
  torin_frost: "torin-skaldsson",
  ignis_khor: "ignis-ashborn",
  malakai_veil: "malakai-dusk",
  rowan_silk: "rowan-belladonna",
  sylva_thorn: "sylva-nightbloom",
  garrick_ash: "garrick-vance",
  brenna_kestrel: "brenna-kestrel",
  sable_marr: "sable-marr",
}

export function portraitSlugForCastId(rawId: string): string | undefined {
  const canon = resolveCastNpcId(rawId)
  const override = PORTRAIT_SLUG_BY_CANON_ID[canon]
  if (override) return override
  const lead = castLeadById(canon)
  if (!lead) return undefined
  return lead.name
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9-]/g, "")
    .toLowerCase()
}

/** Public web path under `public/images/eldoria/cartoon/portraits/`. */
export function castPortraitWebPath(rawId: string, mood: PortraitMood = "neutral"): string | undefined {
  const slug = portraitSlugForCastId(rawId)
  if (!slug) return undefined
  return `/images/eldoria/cartoon/portraits/portrait-${slug}-${mood}.webp`
}

export function castPortraitAssetBasename(rawId: string, mood: PortraitMood = "neutral"): string | undefined {
  const slug = portraitSlugForCastId(rawId)
  if (!slug) return undefined
  return `portrait-${slug}-${mood}.webp`
}