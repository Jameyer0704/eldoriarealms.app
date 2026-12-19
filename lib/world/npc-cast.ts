import type { LoveInterestPreference } from "@/lib/game/character-meta"
import type { StoryMemoryNpc } from "@/lib/game/story-memory"

export interface CastNpcDefinition {
  id: string
  name: string
  role: string
  voice: string
  traits: string[]
  want: string
  secret: string
  gender: "woman" | "man" | "enby"
  romanceable: boolean
  region: string
  faction?: string
  age?: number
  archetype?: string
  flaw?: string
  tells?: string[]
  likes?: string[]
  dislikes?: string[]
  giftTaste?: {
    loved: string[]
    liked: string[]
    disliked: string[]
    hated: string[]
  }
}

/** Recurring cast — 10 NPCs, six romanceable love interests with distinct voices. */
export const ELDORIA_NPC_CAST: CastNpcDefinition[] = [
  {
    id: "kael_rivervale",
    name: "Kael Thornmantle",
    role: "Rivervale innkeeper's son turned smuggler",
    voice: "low, amused, watchful",
    traits: ["smuggler", "in-debt", "watchful"],
    want: "Pay off a debt without selling his family's inn",
    secret: "He carries letters for the Veiled Circle",
    gender: "man",
    romanceable: true,
    region: "Rivervale",
    faction: "veiled_circle",
  },
  {
    id: "sera_llerivalen",
    name: "Seraphine DuMont",
    role: "Queen's handmaiden with a razor smile",
    voice: "polished, dry, dangerously patient",
    traits: ["court-trained", "patient", "cataloguer"],
    want: "Survive the court without becoming a pawn",
    secret: "She is cataloguing who the Hollow Crown has unmade",
    gender: "woman",
    romanceable: true,
    region: "Llerivalen",
    faction: "crown",
  },
  {
    id: "theron_frosthold",
    name: "Theron Ashvein",
    role: "Frosthold exile knight",
    voice: "clipped, honour-bound, slow to trust",
    traits: ["exile", "honour-bound", "slow-trust"],
    want: "Reclaim his name from a false accusation",
    secret: "He refused an order to burn a village",
    gender: "man",
    romanceable: true,
    region: "Frosthold",
  },
  {
    id: "lyra_silvergale",
    name: "Lyra Moonwhisper",
    role: "Silver Concord archivist",
    voice: "melodic, fierce, old-soul",
    traits: ["archivist", "fierce", "old-soul"],
    want: "Recover a stolen memory-vault shard",
    secret: "She knows the player's bloodline appears in erased records",
    gender: "woman",
    romanceable: true,
    region: "Silvergale",
    faction: "silver_concord",
  },
  {
    id: "daren_ember",
    name: "Daren Coalhand",
    role: "Emberforge smith-artificer",
    voice: "rough warmth, teasing, hands always busy",
    traits: ["smith", "teasing", "restless-hands"],
    want: "Finish a blade that can wound a memory-thief",
    secret: "The Ember Pact wants the blade for themselves",
    gender: "man",
    romanceable: true,
    region: "Emberforge",
    faction: "ember_pact",
  },
  {
    id: "isyra_veil",
    name: "Isyra Vale",
    role: "Veiled Circle agent",
    voice: "whispered, precise, velvet threat",
    traits: ["agent", "precise", "velvet-threat"],
    want: "Hunt the Hollow Crown's supplier",
    secret: "They are not the Circle's only agent in Rivervale",
    gender: "enby",
    romanceable: true,
    region: "Rivervale",
    faction: "veiled_circle",
  },
  {
    id: "marrow_silkwood",
    name: "Marrow Wick",
    role: "Silkwood guide",
    voice: "cheerful, uncanny, toothy grin",
    traits: ["guide", "uncanny", "story-price"],
    want: "Escort travelers—for a price in stories",
    secret: "The forest told them the player's fate",
    gender: "enby",
    romanceable: false,
    region: "Silkwood",
  },
  {
    id: "commander_ash",
    name: "Commander Venn",
    role: "Ashbound mercenary captain",
    voice: "barking, pragmatic, scarred laugh",
    traits: ["captain", "pragmatic", "scarred-laugh"],
    want: "Win the next contract and keep her company alive",
    secret: "She has already been paid to start the Marches' war",
    gender: "woman",
    romanceable: false,
    region: "The Ashbound Marches",
    faction: "ashbound_companies",
  },
  {
    id: "prior_aldrin",
    name: "Prior Aldrin",
    role: "Traveling healer-priest",
    voice: "gentle, stubborn faith, tired eyes",
    traits: ["healer", "stubborn", "tired"],
    want: "Shelter refugees without picking a king",
    secret: "He blesses weapons on both sides of the border",
    gender: "man",
    romanceable: false,
    region: "Rivervale",
  },
  {
    id: "gran_innkeep",
    name: "Gran Hesk",
    role: "Tarnished Flagon proprietor",
    voice: "bossy, warm, hears everything",
    traits: ["innkeep", "bossy", "hears-everything"],
    want: "Keep Rivervale's peace for one more season",
    secret: "Her late husband hid Crown debts in the cellar",
    gender: "woman",
    romanceable: false,
    region: "Rivervale",
  },
]

/** Harbor romance profiles (Batch A). Kept separate from ELDORIA_NPC_CAST so CAST_NPC_LIBRARY does not require sensory rows yet. */
export const HARBOR_ROMANCE_CAST: CastNpcDefinition[] = [
  {
    id: "ysra_venn",
    name: "Ysra Venn",
    role: "Harbor ferry captain",
    voice: "teasing, steady, salt-rough warmth",
    traits: ["captain", "steady", "salt-warm"],
    want: "Get the last twelve passengers across",
    secret: "Fears no one stays once they reach dry land",
    gender: "woman",
    romanceable: true,
    region: "Lantern Quay",
    age: 31,
    archetype: "guarded romantic",
    flaw: "Fears abandonment at the far bank",
    tells: ["thumb on the gangplank rope", "quick laugh", "weathered hands"],
    likes: ["honesty", "shared work", "pear blossoms"],
    dislikes: ["being pitied", "broken promises"],
    giftTaste: {
      loved: ["i_pear_blossom_comb", "i_salt_glass_bead"],
      liked: ["i_honey_cakes", "i_ferry_rope_bracelet"],
      disliked: ["i_court_perfume"],
      hated: ["i_forged_seal_rubbing"],
    },
  },
  {
    id: "orren_vale",
    name: "Orren Vale",
    role: "Royal astronomer at the Tide Observatory",
    voice: "precise, shy wit, formal",
    traits: ["astronomer", "formal", "shy-wit"],
    want: "Prove the court sells places on the tide register",
    secret: "Hides feeling behind calculations",
    gender: "man",
    romanceable: true,
    region: "Tide Observatory",
    age: 35,
    archetype: "scholar romantic",
    flaw: "Deflects with mathematics",
    tells: ["adjusts his cuffs", "steady hands on brass", "quiet blink"],
    likes: ["curiosity", "patience", "star lore"],
    dislikes: ["being rushed", "flattery"],
    giftTaste: {
      loved: ["i_brass_star_chart", "i_dawn_lens"],
      liked: ["i_ink_and_quill", "i_honey_cakes"],
      disliked: ["i_ferry_rope_bracelet"],
      hated: ["i_court_perfume"],
    },
  },
  {
    id: "miri_lark",
    name: "Miri",
    role: "Keeper of the Lantern & Lark",
    voice: "warm, sharp-eyed, playful",
    traits: ["innkeeper", "sharp-eyed", "playful"],
    want: "Learn who signed the hero's name in her guest book",
    secret: "Trusts slowly after being used for gossip",
    gender: "woman",
    romanceable: true,
    region: "The Lantern & Lark",
    age: 28,
    archetype: "warm wit",
    flaw: "Guards guest secrets fiercely",
    tells: ["taps a glass rim", "quick smile", "tilts her head"],
    likes: ["good listeners", "kindness to staff", "music"],
    dislikes: ["liars", "loud boasts"],
    giftTaste: {
      loved: ["i_lark_song_box", "i_honey_cakes"],
      liked: ["i_pear_blossom_comb", "i_harbor_lantern"],
      disliked: ["i_forged_seal_rubbing"],
      hated: ["i_court_perfume"],
    },
  },
  {
    id: "cael_maren",
    name: "Lord Cael Maren",
    role: "Heir of Maren Manor",
    voice: "elegant, guarded, quietly lonely",
    traits: ["heir", "guarded", "charming"],
    want: "Keep the manor from being seized by the court",
    secret: "Proud; deflects with charm when cornered",
    gender: "man",
    romanceable: true,
    region: "Maren Manor",
    age: 29,
    archetype: "lonely noble",
    flaw: "Deflects vulnerability with charm",
    tells: ["smooths his cuff", "half-smile", "still posture"],
    likes: ["candor", "boldness", "art"],
    dislikes: ["deceit", "being handled"],
    giftTaste: {
      loved: ["i_court_perfume", "i_brass_star_chart"],
      liked: ["i_dawn_lens", "i_ink_and_quill"],
      disliked: ["i_honey_cakes"],
      hated: ["i_ferry_rope_bracelet"],
    },
  },
]

export function castNpcDefinitions(): CastNpcDefinition[] {
  return [...ELDORIA_NPC_CAST, ...HARBOR_ROMANCE_CAST]
}

export function initialNpcStates(): StoryMemoryNpc[] {
  return castNpcDefinitions().map((n) => ({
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

export function romanceInterestsForPreference(preference: LoveInterestPreference | undefined): string[] {
  const pool = castNpcDefinitions().filter((n) => n.romanceable)
  if (!preference || preference === "story-first" || preference === "anyone") {
    return pool.map((n) => n.name)
  }
  if (preference === "men") return pool.filter((n) => n.gender === "man").map((n) => n.name)
  if (preference === "women") return pool.filter((n) => n.gender === "woman").map((n) => n.name)
  return pool.map((n) => n.name)
}

export function npcDefinitionById(id: string): CastNpcDefinition | undefined {
  return castNpcDefinitions().find((n) => n.id === id)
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