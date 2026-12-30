import type { LoveInterestPreference } from "@/lib/game/character-meta"
import type { StoryMemoryNpc } from "@/lib/game/story-memory"
import {
  LEGACY_LORE_ROLE_BY_LEAD_ID,
  castDefinitionFromLead,
} from "@/lib/world/cast/lead-definition"
import { CAST_ROMANCE_LEADS } from "@/lib/world/cast/leads"
import { NON_ROMANCE_CAST_NPCS } from "@/lib/world/cast/non-romance-npcs"
import { resolveCastNpcId } from "@/lib/world/cast/content-ids"
import { UNSEEDED_NPC_REFERENCE_IDS } from "@/lib/world/cast/supporting-npcs"
import type { CastNpcDefinition } from "@/lib/world/cast/types"

export type { CastNpcDefinition } from "@/lib/world/cast/types"

const LEAD_DEFINITIONS: CastNpcDefinition[] =
  CAST_ROMANCE_LEADS.map((lead) => castDefinitionFromLead(lead))

const SHOWCASE_CAST_IDS = [
  "kael_rivervale",
  "sera_llerivalen",
  "theron_frosthold",
  "lyra_silvergale",
  "daren_ember",
  "isyra_veil",
  "marrow_silkwood",
  "commander_ash",
  "prior_aldrin",
  "gran_innkeep",
] as const

/**
 * Realm showcase companions (legacy `CAST_NPC_LIBRARY` / lore pages).
 * Harbor leads live in the full registry via `castNpcDefinitions()` but are listed
 * separately here so content adapters without sensory rows stay scoped.
 */
function definitionById(id: string): CastNpcDefinition | undefined {
  return (
    LEAD_DEFINITIONS.find((n) => n.id === id) ??
    NON_ROMANCE_CAST_NPCS.find((n) => n.id === id)
  )
}

export const ELDORIA_NPC_CAST: CastNpcDefinition[] = SHOWCASE_CAST_IDS.map((id) => {
  const row = definitionById(id)
  if (!row) throw new Error(`Missing showcase cast npc ${id}`)
  const loreRole = LEGACY_LORE_ROLE_BY_LEAD_ID[id]
  return loreRole ? { ...row, role: loreRole } : row
})

/** Harbor romance leads (Batch A) — same rows as in the consolidated roster. */
export const HARBOR_ROMANCE_CAST: CastNpcDefinition[] = LEAD_DEFINITIONS.filter((n) =>
  ["ysra_venn", "orren_vale", "miri_lark", "cael_maren", "nerissa_tide"].includes(n.id),
)

let cachedAll: CastNpcDefinition[] | null = null

function buildAllDefinitions(): CastNpcDefinition[] {
  const byId = new Map<string, CastNpcDefinition>()
  for (const row of [...LEAD_DEFINITIONS, ...NON_ROMANCE_CAST_NPCS]) {
    byId.set(row.id, row)
  }
  return [...byId.values()]
}

export function castNpcDefinitions(): CastNpcDefinition[] {
  if (!cachedAll) cachedAll = buildAllDefinitions()
  return cachedAll
}

export function initialNpcStates(): StoryMemoryNpc[] {
  return castNpcDefinitions().filter((n) => !UNSEEDED_NPC_REFERENCE_IDS.has(n.id)).map((n) => ({
    id: n.id,
    name: n.name,
    role: n.role,
    voice: n.voice,
    want: n.want,
    secret: n.secret,
    gender: n.gender,
    romanceable: n.romanceable,
    traits: n.traits,
    affection: 0,
    disposition: "curious",
    lastSeen: n.region,
    spokeRecently: false,
  }))
}

export function romanceInterestsForPreference(
  preference: LoveInterestPreference | undefined,
): string[] {
  const pool = castNpcDefinitions().filter((n) => n.romanceable)
  if (!preference || preference === "story-first" || preference === "anyone") {
    return pool.map((n) => n.name)
  }
  if (preference === "men") return pool.filter((n) => n.gender === "man").map((n) => n.name)
  if (preference === "women") return pool.filter((n) => n.gender === "woman").map((n) => n.name)
  return pool.map((n) => n.name)
}

export function npcDefinitionById(id: string): CastNpcDefinition | undefined {
  const canon = resolveCastNpcId(id)
  return castNpcDefinitions().find((n) => n.id === canon)
}

export function primaryCompanionCue(canonId: string | undefined): string {
  if (!canonId) return ""
  const def = npcDefinitionById(canonId)
  if (!def) return ""
  return `${def.name} (${def.role}).`
}

export function npcDefinitionByName(name: string): CastNpcDefinition | undefined {
  const key = name.trim().toLowerCase()
  return castNpcDefinitions().find((n) => n.name.toLowerCase() === key)
}