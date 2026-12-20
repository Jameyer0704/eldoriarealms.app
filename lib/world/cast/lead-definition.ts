import type { CastLeadProfile, CastNpcDefinition } from "@/lib/world/cast/types"

const FACTION_BY_LEAD_ID: Record<string, string> = {
  kael_rivervale: "veiled_circle",
  isyra_veil: "veiled_circle",
  sera_llerivalen: "crown",
  lyra_silvergale: "silver_concord",
  daren_ember: "ember_pact",
}

/** Public role lines from the pre-consolidation `npc-cast.ts` registry (SEO + world realms). */
export const CANON_REGISTRY_ROLE_BY_LEAD_ID: Record<string, string> = {
  kael_rivervale: "Rivervale innkeeper's son turned smuggler",
  sera_llerivalen: "Queen's handmaiden with a razor smile",
  theron_frosthold: "Frosthold exile knight",
  lyra_silvergale: "Silver Concord archivist",
  daren_ember: "Emberforge smith-artificer",
  isyra_veil: "Veiled Circle agent",
}

/** Shorter lore-page blurbs for the showcase `ELDORIA_NPC_CAST` slice. */
export const LEGACY_LORE_ROLE_BY_LEAD_ID: Record<string, string> = {
  kael_rivervale: "Rivervale innkeeper's son turned smuggler",
  sera_llerivalen: "Queen's handmaiden",
  theron_frosthold: "Frosthold exile knight",
  lyra_silvergale: "Silver Concord archivist",
  daren_ember: "Emberforge smith-artificer",
  isyra_veil: "Veiled Circle agent",
}

function genderForDefinition(
  gender: CastLeadProfile["gender"],
): CastNpcDefinition["gender"] {
  if (gender === "nonbinary") return "enby"
  return gender
}

/** Project a hand-authored lead profile into the legacy `CastNpcDefinition` registry shape. */
export function castDefinitionFromLead(lead: CastLeadProfile): CastNpcDefinition {
  const secret =
    lead.secret?.trim() || lead.flaw?.trim() || `Keeps more than they say about ${lead.name}.`
  return {
    id: lead.id,
    name: lead.name,
    role: CANON_REGISTRY_ROLE_BY_LEAD_ID[lead.id] ?? lead.role,
    voice: lead.voice,
    traits: lead.traits,
    want: lead.want,
    secret,
    gender: genderForDefinition(lead.gender),
    romanceable: true,
    region: lead.region,
    ...(FACTION_BY_LEAD_ID[lead.id] ? { faction: FACTION_BY_LEAD_ID[lead.id] } : {}),
    age: lead.age,
    archetype: lead.archetype,
    flaw: lead.flaw,
    tells: lead.traits.slice(0, 3),
    likes: lead.giftTaste.loved,
    dislikes: lead.giftTaste.hated,
    giftTaste: lead.giftTaste,
  }
}