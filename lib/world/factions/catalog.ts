import type { CanonFactionId, FactionDefinition } from "@/lib/world/factions/types"

/** Five canon factions — `world-bible.md` §4 (+ Harbor Guilds remain ambient, not a joinable faction). */
export const FACTION_CATALOG: readonly FactionDefinition[] = [
  {
    id: "crown",
    name: "The Crown of Llerivalen",
    publicFace: "Order, law, protection of the realm",
    secretAgenda:
      "Feeding erased names into the Hollow Crown to keep the capital's wards from collapsing",
    emblemAesthetic: "Gold hollow circlet on deep navy",
    homeRegionId: "llerivalen",
  },
  {
    id: "silver_concord",
    name: "Silver Concord",
    publicFace: "Keepers of history, libraries, and star-charts",
    secretAgenda:
      "Recovering stolen Memory-Vault shards before mortal kings rewrite bloodlines",
    emblemAesthetic: "Silver crescent & quill",
    homeRegionId: "silvergale",
  },
  {
    id: "ember_pact",
    name: "Ember Pact",
    publicFace: "Master smiths and rune-engineers",
    secretAgenda:
      "Forging Cindervow, a blade capable of shattering—or seizing—the Hollow Crown",
    emblemAesthetic: "Hammered brass flame",
    homeRegionId: "emberforge",
  },
  {
    id: "ashbound_companies",
    name: "Ashbound Companies",
    publicFace: "Hired shields patrolling the border",
    secretAgenda:
      "Already paid by a Crown conspirator to ignite a border war that hides mass erasures",
    emblemAesthetic: "Scorched wolf-banner",
    homeRegionId: "ashbound_marches",
  },
  {
    id: "veiled_circle",
    name: "The Veiled Circle",
    publicFace: "Rumored myth of rebel mages",
    secretAgenda:
      "Hunting the Hollow Crown's supplier from inside Rivervale and the Harbor",
    emblemAesthetic: "Ink-black moth with rose veins",
    homeRegionId: "rivervale",
  },
] as const

const byId = new Map(FACTION_CATALOG.map((f) => [f.id, f]))

export function factionById(id: CanonFactionId): FactionDefinition | undefined {
  return byId.get(id)
}

export function isCanonFactionId(id: string): id is CanonFactionId {
  return byId.has(id as CanonFactionId)
}