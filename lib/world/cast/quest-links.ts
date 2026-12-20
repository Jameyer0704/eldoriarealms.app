import type { QuestKind } from "@/lib/game/quests/types"
import { CAST_ROMANCE_LEADS } from "@/lib/world/cast/leads"

/** Typed bridge between cast leads and Stream M quest library ids (no runtime quest engine import). */
export interface CastLeadQuestLink {
  leadId: string
  /** Primary player-facing romance quest chain for this lead. */
  romanceQuestIds: readonly string[]
  /** Optional main-story chapter quest that intersects this lead's region. */
  mainStoryQuestIds?: readonly string[]
  questKinds?: readonly QuestKind[]
}

const ROMANCE_QUEST_BY_LEAD: Record<string, readonly string[]> = {
  ysra_venn: ["q_ysra_crossing"],
  orren_vale: ["q_orren_star"],
  kael_rivervale: ["q_rv_kael_debt"],
  isyra_veil: ["q_rv_isyra_veils"],
  sera_llerivalen: ["q_ll_sera_catalogue"],
  lyra_silvergale: ["q_sg_lyra_echoes"],
  theron_frosthold: ["q_fh_theron_name"],
  daren_ember: ["q_ef_daren_crucible"],
}

const MAIN_STORY_TOUCH_BY_LEAD: Record<string, readonly string[]> = {
  ysra_venn: ["q_names_that_fade"],
  orren_vale: ["q_names_that_fade"],
  miri_lark: ["q_names_that_fade"],
  cael_maren: ["q_names_that_fade"],
  nerissa_tide: ["q_names_that_fade"],
  kael_rivervale: ["q_rv_bridge_ledger"],
  isyra_veil: ["q_rv_bridge_ledger"],
  tomas_briar: ["q_rv_bridge_ledger"],
  sera_llerivalen: ["q_ll_glass_masquerade"],
  voss_valen: ["q_ll_glass_masquerade"],
  calista_vane: ["q_ll_glass_masquerade"],
  lyra_silvergale: ["q_sg_vault_shard"],
  zephyr_quill: ["q_sg_vault_shard"],
  corvus_ash: ["q_sg_vault_shard"],
  theron_frosthold: ["q_fh_wolf_oath"],
  brenna_kestrel: ["q_fh_wolf_oath"],
  freya_iron: ["q_fh_wolf_oath"],
  torin_frost: ["q_fh_wolf_oath"],
  daren_ember: ["q_ef_cindervow"],
  sable_marr: ["q_ef_cindervow"],
  ignis_khor: ["q_ef_cindervow"],
  malakai_veil: ["q_ef_cindervow"],
  rowan_silk: ["q_sw_story_price"],
  sylva_thorn: ["q_sw_story_price"],
  garrick_ash: ["q_am_cinderwatch"],
}

export const CAST_LEAD_QUEST_LINKS: CastLeadQuestLink[] = CAST_ROMANCE_LEADS.map((lead) => ({
  leadId: lead.id,
  romanceQuestIds: ROMANCE_QUEST_BY_LEAD[lead.id] ?? [],
  ...(MAIN_STORY_TOUCH_BY_LEAD[lead.id]
    ? { mainStoryQuestIds: MAIN_STORY_TOUCH_BY_LEAD[lead.id] }
    : {}),
}))

export function castLeadQuestLink(leadId: string): CastLeadQuestLink | undefined {
  return CAST_LEAD_QUEST_LINKS.find((row) => row.leadId === leadId)
}

export function romanceQuestIdsForLead(leadId: string): readonly string[] {
  return castLeadQuestLink(leadId)?.romanceQuestIds ?? []
}

export function allQuestIdsForLead(leadId: string): readonly string[] {
  const link = castLeadQuestLink(leadId)
  if (!link) return []
  return [...link.romanceQuestIds, ...(link.mainStoryQuestIds ?? [])]
}