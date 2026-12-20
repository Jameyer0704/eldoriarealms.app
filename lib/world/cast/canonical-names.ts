import { resolveCastNpcId } from "@/lib/world/cast/content-ids"
import { CAST_ROMANCE_LEADS, normalizeCastLeadName } from "@/lib/world/cast/leads"
import { castNpcDefinitions, npcDefinitionById } from "@/lib/world/npc-cast"

/** Named non-romance canon NPCs that must not duplicate as emergent (`emergent-romance.md` §3). */
export const NAMED_CANON_NPC_NORMALIZED = new Set(
  [
    "Gran Hesk",
    "Prior Aldrin",
    "Marrow Wick",
    "Commander Venn",
    "Queen Vespera",
    "Bailiff Vane",
    "Mara",
  ].map((n) => normalizeCastLeadName(n)),
)

function matchesLeadName(key: string, leadName: string): boolean {
  const nk = normalizeCastLeadName(leadName)
  if (nk === key) return true
  const first = nk.split(" ")[0]
  return key.length >= 3 && first === key
}

export function isCanonCastName(name: string): boolean {
  const key = normalizeCastLeadName(name)
  if (NAMED_CANON_NPC_NORMALIZED.has(key)) return true
  if (CAST_ROMANCE_LEADS.some((lead) => matchesLeadName(key, lead.name))) {
    return true
  }
  return castNpcDefinitions().some((n) => matchesLeadName(key, n.name))
}

export function canonNpcIdForName(name: string): string | null {
  const key = normalizeCastLeadName(name)
  const lead = CAST_ROMANCE_LEADS.find((l) => normalizeCastLeadName(l.name) === key)
  if (lead) return lead.id
  const def = castNpcDefinitions().find((n) => normalizeCastLeadName(n.name) === key)
  return def?.id ?? null
}

/** Resolve Sage kebab-case npc id or display name to a canon cast id. */
export function canonNpcIdFromContentRef(ref: string): string | null {
  const byId = resolveCastNpcId(ref)
  if (npcDefinitionById(byId)) return byId
  return canonNpcIdForName(ref)
}