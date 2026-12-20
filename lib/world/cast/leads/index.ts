import { ASHBOUND_ROMANCE_LEADS } from "@/lib/world/cast/leads/ashbound"
import { EMBERFORGE_ROMANCE_LEADS } from "@/lib/world/cast/leads/emberforge"
import { FROSTHOLD_ROMANCE_LEADS } from "@/lib/world/cast/leads/frosthold"
import { HARBOR_ROMANCE_LEADS } from "@/lib/world/cast/leads/harbor"
import { LLERIVALEN_ROMANCE_LEADS } from "@/lib/world/cast/leads/llerivalen"
import { RIVERVALE_ROMANCE_LEADS } from "@/lib/world/cast/leads/rivervale"
import { SILKWOOD_ROMANCE_LEADS } from "@/lib/world/cast/leads/silkwood"
import { SILVERGALE_ROMANCE_LEADS } from "@/lib/world/cast/leads/silvergale"
import type { CastLeadProfile } from "@/lib/world/cast/types"

export const CAST_ROMANCE_LEADS: CastLeadProfile[] = [
  ...HARBOR_ROMANCE_LEADS,
  ...RIVERVALE_ROMANCE_LEADS,
  ...LLERIVALEN_ROMANCE_LEADS,
  ...SILVERGALE_ROMANCE_LEADS,
  ...FROSTHOLD_ROMANCE_LEADS,
  ...EMBERFORGE_ROMANCE_LEADS,
  ...SILKWOOD_ROMANCE_LEADS,
  ...ASHBOUND_ROMANCE_LEADS,
]

const BY_ID = new Map(CAST_ROMANCE_LEADS.map((lead) => [lead.id, lead]))

export function castLeadById(id: string): CastLeadProfile | undefined {
  return BY_ID.get(id)
}

export function castLeadByNormalizedName(name: string): CastLeadProfile | undefined {
  const key = normalizeCastLeadName(name)
  return CAST_ROMANCE_LEADS.find((lead) => normalizeCastLeadName(lead.name) === key)
}

export function normalizeCastLeadName(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, " ")
    .replace(/^(lord|lady|captain|sir|dr|duchess)\.?\s+/i, "")
    .toLowerCase()
}

export const CAST_LEAD_IDS = CAST_ROMANCE_LEADS.map((l) => l.id)