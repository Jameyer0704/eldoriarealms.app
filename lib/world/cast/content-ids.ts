import { CAST_ROMANCE_LEADS } from "@/lib/world/cast/leads"

/**
 * Sage / explore content NPC ids (kebab-case) → canon underscore ids in npc-cast.
 * Backfill cast ids from `content/backfill-cast` and explore validator.
 */
export const SAGE_CONTENT_NPC_ID_ALIASES: Record<string, string> = {
  "nerissa-tide": "nerissa_tide",
  "tomas-briar": "tomas_briar",
  "voss-valen": "voss_valen",
  "calista-vane": "calista_vane",
  "zephyr-quill": "zephyr_quill",
  "corvus-ash": "corvus_ash",
  "starfall-archivist-halden-thalas": "halden_thalas",
  "ysra-venn": "ysra_venn",
  "orren-vale": "orren_vale",
  "miri-lark": "miri_lark",
  "cael-maren": "cael_maren",
  "kael-thornmantle": "kael_rivervale",
  "seraphine-dumont": "sera_llerivalen",
  "lyra-moonwhisper": "lyra_silvergale",
  "theron-ashvein": "theron_frosthold",
  "daren-coalhand": "daren_ember",
  "isyra-vale": "isyra_veil",
  "brenna-kestrel": "brenna_kestrel",
  "sable-marr": "sable_marr",
}

const LEAD_ID_SET = new Set(CAST_ROMANCE_LEADS.map((l) => l.id))

/** Normalize any content or engine npc id to the canon cast id, if known. */
export function resolveCastNpcId(rawId: string): string {
  const trimmed = rawId.trim()
  if (!trimmed) return trimmed
  const alias = Object.hasOwn(SAGE_CONTENT_NPC_ID_ALIASES, trimmed) ? SAGE_CONTENT_NPC_ID_ALIASES[trimmed] : undefined
  if (alias) return alias
  if (LEAD_ID_SET.has(trimmed)) return trimmed
  if (trimmed.includes("-")) {
    const underscored = trimmed.replace(/-/g, "_")
    if (LEAD_ID_SET.has(underscored)) return underscored
  }
  return trimmed
}

const NON_ROMANCE_IDS = new Set([
  "marrow_silkwood",
  "commander_ash",
  "prior_aldrin",
  "gran_innkeep",
  "halden_thalas",
])

export function isKnownCastNpcId(rawId: string): boolean {
  const canon = resolveCastNpcId(rawId)
  return LEAD_ID_SET.has(canon) || NON_ROMANCE_IDS.has(canon)
}