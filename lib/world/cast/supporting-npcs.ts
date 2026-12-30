import type { CastNpcDefinition } from "@/lib/world/cast/types"

/**
 * Named supporting NPCs from authored dialogue, quests and locations that are not
 * romance leads. They are seeded into initial story memory so the authored
 * dialogue engine (which skips NPCs with no memory row) can offer their lines.
 * All are non-romanceable. Names, roles and wants come from the authored content.
 */
export const SUPPORTING_CAST_NPCS: CastNpcDefinition[] = [
  {
    id: "corwin_tamsell",
    name: "Corwin Tamsell",
    role: "Crown clerk",
    voice: "formal, dry, counts everything twice",
    traits: ["clerk", "crown", "discreet"],
    want: "Bring proof of the forged seal to the customs gate",
    secret: "",
    gender: "man",
    romanceable: false,
    region: "Harbor Estuary",
  },
  {
    id: "nyx_arden",
    name: "Nyx Arden",
    role: "Veiled Circle agent",
    voice: "quiet, hooded, speaks in riddles",
    traits: ["veiled-circle", "secretive"],
    want: "Keep the memory-ink moving through the dead drops",
    secret: "",
    gender: "enby",
    romanceable: false,
    region: "Harbor Estuary",
  },
  {
    id: "dame_ilsa_brennick",
    name: "Dame Ilsa Brennick",
    role: "Silver Concord historian",
    voice: "precise, indignant, protective of records",
    traits: ["silver-concord", "historian"],
    want: "Preserve the treaty stones and portraits before the Crown's chisels finish",
    secret: "",
    gender: "woman",
    romanceable: false,
    region: "Harbor Estuary",
    faction: "silver_concord",
  },
  {
    id: "high_queen_vespera",
    name: "High Queen Vespera",
    role: "High Queen of Llerivalen",
    voice: "regal, watchful, remembers every name",
    traits: ["queen", "court"],
    want: "Keep the court's memories from the Crown",
    secret: "",
    gender: "woman",
    romanceable: false,
    region: "Llerivalen",
  },
  {
    id: "lord_inquisitor_malcor",
    name: "Lord Inquisitor Malcor",
    role: "Court inquisitor",
    voice: "cold, patient, probing",
    traits: ["inquisitor", "court"],
    want: "Learn which memories the court's guests carry",
    secret: "",
    gender: "man",
    romanceable: false,
    region: "Llerivalen",
  },
  {
    id: "court_herald_aurelien_moreau",
    name: "Aurelien Moreau",
    role: "Court herald",
    voice: "ceremonial, observant, fond of sealed favors",
    traits: ["herald", "court"],
    want: "See every sealed favor reach the right guest",
    secret: "",
    gender: "enby",
    romanceable: false,
    region: "Llerivalen",
  },
  {
    id: "tide_clerk_celeste_renard",
    name: "Celeste Renard",
    role: "Tide clerk",
    voice: "careful, curious, ink-stained",
    traits: ["clerk", "ledger"],
    want: "Learn whose life was priced in a ledger line with a sum and no name",
    secret: "",
    gender: "woman",
    romanceable: false,
    region: "Llerivalen",
  },
  {
    id: "vow_keeper_sael_rowan",
    name: "Sael Rowan",
    role: "Vow Grove keeper",
    voice: "soft-spoken, solemn, listens to the bark",
    traits: ["vow-keeper", "grove"],
    want: "Learn who sealed a name away in the Vow Grove",
    secret: "",
    gender: "enby",
    romanceable: false,
    region: "Silvergale",
  },
  {
    id: "moonwell_keeper_tamsin_wren",
    name: "Tamsin Wren",
    role: "Moonwell keeper",
    voice: "gentle, knowing, warns before answering",
    traits: ["moonwell", "keeper"],
    want: "Learn whose bracelet lies on the moonwell rim",
    secret: "",
    gender: "enby",
    romanceable: false,
    region: "Silvergale",
  },
  {
    id: "concord_courier_elowen_farrow",
    name: "Elowen Farrow",
    role: "Silver Concord courier",
    voice: "brisk, alert, notices who follows",
    traits: ["courier", "silver-concord"],
    want: "Carry letters between the groves and the capital safely",
    secret: "",
    gender: "enby",
    romanceable: false,
    region: "Silvergale",
    faction: "silver_concord",
  },
  {
    id: "general_korr",
    name: "General Korr",
    role: "Mercenary general",
    voice: "hard, transactional, commanding",
    traits: ["general", "mercenary"],
    want: "Hold the north for whoever pays",
    secret: "",
    gender: "man",
    romanceable: false,
    region: "Frosthold",
  },
  {
    id: "spared_village_elder_hildi_brann",
    name: "Hildi Brann",
    role: "Spared Village elder",
    voice: "steady, wary of riders, grateful",
    traits: ["elder", "village"],
    want: "See the villagers' testimony for Theron heard",
    secret: "",
    gender: "enby",
    romanceable: false,
    region: "Frosthold",
  },
  {
    id: "crown_envoy_isolde_varr",
    name: "Isolde Varr",
    role: "Crown envoy",
    voice: "polished, patient, conditional",
    traits: ["envoy", "crown"],
    want: "Put Crown officers on Blackmere's walls through peace terms",
    secret: "",
    gender: "woman",
    romanceable: false,
    region: "Frosthold",
  },
  {
    id: "gate_quartermaster_brakka_holt",
    name: "Brakka Holt",
    role: "Gate quartermaster",
    voice: "gruff, busy, tally-minded",
    traits: ["quartermaster", "gate"],
    want: "Stop the night cargo losses at the caravan gate",
    secret: "",
    gender: "enby",
    romanceable: false,
    region: "Emberforge",
  },
  {
    id: "tavern_keeper_osric_brann",
    name: "Osric Brann",
    role: "Forge Quarter tavern keeper",
    voice: "warm, wry, keeps the peace",
    traits: ["tavern", "keeper"],
    want: "Keep old grudges from turning into hammer fights",
    secret: "",
    gender: "man",
    romanceable: false,
    region: "Emberforge",
  },
  {
    id: "arch_artificer_sola",
    name: "Arch-Artificer Sola",
    role: "Arch-artificer of the Pact",
    voice: "fervent, brilliant, relentless",
    traits: ["artificer", "pact"],
    want: "Make something greater than the Crown the Pact once made",
    secret: "",
    gender: "woman",
    romanceable: false,
    region: "Emberforge",
  },
  {
    id: "briar_queen_sylphira",
    name: "Briar Queen Sylphira",
    role: "Briar Queen of Silkwood",
    voice: "dreamlike, sweet, dangerous",
    traits: ["queen", "briar"],
    want: "Keep dreamers in her court forever",
    secret: "",
    gender: "woman",
    romanceable: false,
    region: "Silkwood",
  },
  {
    id: "corin_marr",
    name: "Corin Marr",
    role: "Mercenary camp soldier, Sable Marr's brother",
    voice: "plain, loyal, grieving",
    traits: ["soldier", "brother"],
    want: "Find which debts on the camp board are forged",
    secret: "",
    gender: "man",
    romanceable: false,
    region: "The Ashbound Marches",
  },
  {
    id: "harbor_rope_seller_tobin_hale",
    name: "Tobin Hale",
    role: "Harbor rope seller",
    voice: "weathered, plainspoken, tar on his knuckles",
    traits: ["merchant", "harbor", "practical"],
    want: "Keep the docks stocked with sound line and lanterns",
    secret: "",
    gender: "man",
    romanceable: false,
    region: "Harbor Estuary",
  },
  {
    id: "salt_market_night_trader_sella_quill",
    name: "Sella Quill",
    role: "Salt Market night trader",
    voice: "low, shrewd, watches the lamps",
    traits: ["merchant", "night-market", "shrewd"],
    want: "Trade clean goods after dusk without drawing customs eyes",
    secret: "",
    gender: "woman",
    romanceable: false,
    region: "Harbor Estuary",
  },
  {
    id: "rivervale_bargeman_bram_tallow",
    name: "Bram Tallow",
    role: "Rivervale bargeman",
    voice: "gruff, river-wise, counts every toll",
    traits: ["bargeman", "rivervale", "merchant"],
    want: "Keep the river barges running past the toll bridge",
    secret: "",
    gender: "man",
    romanceable: false,
    region: "Rivervale",
  },
]

/**
 * Harbor locals that spawn on the map and give quests but are not part of the
 * story-memory roster. World talk uses these for names and roles only.
 */
export type LocalNpcIdentity = {
  id: string
  name: string
  role: string
  voice: string
  want: string
}

export const HARBOR_LOCAL_NPCS: LocalNpcIdentity[] = [
  {
    id: "mara",
    name: "Mara",
    role: "Moon Garden bell keeper",
    voice: "practical, watchful, key at her belt",
    want: "Find the stair lantern that goes missing every few nights",
  },
  {
    id: "pell_ashby",
    name: "Pell Ashby",
    role: "Salt Market trader",
    voice: "brisk, sharp-eyed, keeps the stall ledger",
    want: "Recover the missing ledger of stall debts",
  },
]

/**
 * The authored "companion" NPC reference means whichever companion travels with
 * the player. It is a registered reference, not a person, and is not seeded
 * into story memory.
 */
export const COMPANION_REFERENCE_NPC: CastNpcDefinition = {
  id: "companion",
  name: "Companion",
  role: "The companion traveling with the player",
  voice: "whoever travels beside the player",
  traits: ["companion"],
  want: "Share the moment with the player",
  secret: "",
  gender: "enby",
  romanceable: false,
  region: "Rivervale",
}

/** Registered identities that are resolvable but never seeded into story memory. */
export const UNSEEDED_NPC_REFERENCE_IDS: ReadonlySet<string> = new Set([
  COMPANION_REFERENCE_NPC.id,
])

export function localNpcIdentityById(id: string): LocalNpcIdentity | undefined {
  const key = id.trim().toLowerCase().replace(/-/g, "_")
  return HARBOR_LOCAL_NPCS.find((n) => n.id === key)
}
