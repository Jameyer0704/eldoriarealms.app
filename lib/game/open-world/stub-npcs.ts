/** Romance leads until cast-roster stream lands (open-actions.md §2.4). */
export const STUB_NPC_IDS = [
  "ysra_venn",
  "miri_lark",
  "kael_thornmantle",
  "isyra_vale",
  "nerissa_tide",
  "calista_moon",
  "zephyr_ash",
  "rowan_fern",
  "malakai_storm",
  "freya_glass",
  "orren_vale",
  "seraphine_dumont",
  "lyra_moonwhisper",
  "daren_coalhand",
  "sable_night",
  "ignis_cinder",
  "tomas_quill",
  "sylva_root",
  "cael_maren",
  "theron_ashvein",
  "brenna_iron",
  "cassian_vale",
  "corvus_raven",
  "torin_glass",
  "garrick_stone",
] as const

export type StubNpcId = (typeof STUB_NPC_IDS)[number]

export const POLY_OPEN_NPC_IDS = new Set<string>([
  "ysra_venn",
  "miri_lark",
  "kael_thornmantle",
  "isyra_vale",
  "nerissa_tide",
  "calista_moon",
  "zephyr_ash",
  "rowan_fern",
  "malakai_storm",
  "freya_glass",
])

export const POLY_CONDITIONAL_NPC_IDS = new Set<string>([
  "orren_vale",
  "seraphine_dumont",
  "lyra_moonwhisper",
  "daren_coalhand",
  "sable_night",
  "ignis_cinder",
  "tomas_quill",
  "sylva_root",
])

export const POLY_EXCLUSIVE_PREF_NPC_IDS = new Set<string>([
  "cael_maren",
  "theron_ashvein",
  "brenna_iron",
  "cassian_vale",
  "corvus_raven",
  "torin_glass",
  "garrick_stone",
])

export const POLY_TRUST_FLOOR = 6