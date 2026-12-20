export interface WorldRealmFaction {
  name: string
  want: string
  href?: string
}

export interface WorldRealmLandmark {
  name: string
  detail: string
}

export interface WorldRealmCompanion {
  id: string
  name: string
  role: string
}

export interface WorldRealmLink {
  href: string
  label: string
}

export interface WorldRealm {
  slug: string
  scenarioId: string
  playSlug: string
  playLabel: string
  regionId: string
  regionHref: string
  title: string
  kicker: string
  summary: string
  ctaLabel: string
  history: readonly string[]
  factions: readonly WorldRealmFaction[]
  landmarks: readonly WorldRealmLandmark[]
  companion: WorldRealmCompanion
  related: readonly WorldRealmLink[]
}

export const WORLD_REALMS: readonly WorldRealm[] = [
  {
    slug: "sunken-court",
    scenarioId: "sunken-court",
    playSlug: "gothic-romance",
    playLabel: "Gothic romance",
    regionId: "llerivalen",
    regionHref: "/world/llerivalen",
    title: "The Sunken Court",
    kicker: "A tide-flooded palace",
    summary:
      "A tide-flooded palace in Llerivalen, where masked clerks keep a dripping ledger and the lamps gutter at every stair.",
    ctaLabel: "Begin Your Story in the Sunken Court",
    history: [
      "Llerivalen built the Sunken Court where the river meets the marble. Each tide climbs one more step, and the clerks move the lamps rather than argue with the sea.",
      "The court still holds its night balls. Favours are spoken behind masks, and a name written in the wrong hand can make a guest a stranger by morning. Seraphine DuMont walks those stairs as the queen's handmaiden, polished and patient, trying to survive the court without becoming a pawn.",
    ],
    factions: [
      {
        name: "The Crown of Llerivalen",
        want: "Stability at any cost; control the narrative of history.",
        href: "/world/crown",
      },
      {
        name: "The tide clerks",
        want: "Keep the lamps above the water and the ledger in one piece.",
      },
    ],
    landmarks: [
      { name: "The lower gallery", detail: "Marble under a film of tidewater, where a ledger can be opened without the hall watching." },
      { name: "The tide gate", detail: "The door the river uses. It is never quite shut." },
      { name: "The masked stair", detail: "Boots echo here before a face arrives." },
    ],
    companion: {
      id: "sera_llerivalen",
      name: "Seraphine DuMont",
      role: "Queen's handmaiden with a razor smile",
    },
    related: [
      { href: "/play/gothic-romance", label: "Gothic romance" },
      { href: "/world/llerivalen", label: "Llerivalen" },
      { href: "/world/sera_llerivalen", label: "Seraphine DuMont" },
      { href: "/world/crown", label: "The Crown of Llerivalen" },
      { href: "/world/blackmere-castle", label: "Blackmere Castle" },
      { href: "/world/starfall-academy", label: "Starfall Academy" },
      { href: "/worlds", label: "All of Eldoria" },
    ],
  },
  {
    slug: "ironspire-heist",
    scenarioId: "ironspire-heist",
    playSlug: "coop-rpg",
    playLabel: "Co-op RPG online",
    regionId: "emberforge",
    regionHref: "/world/emberforge",
    title: "Ironspire",
    kicker: "A vault on a ticking bell",
    summary:
      "Emberforge's Ironspire holds a blade on the third hook, and the shift bell says the vault will not wait.",
    ctaLabel: "Begin Your Story in Ironspire",
    history: [
      "Emberforge grew around volcanic forges. Grudges cool slower than the glass, and a brand still warm from the fire can open a door the next shift has not locked.",
      "Ironspire is the vault above those forges. Daren Coalhand works with restless hands and wants a blade finished before the bell decides who holds it. The Ember Pact wants a weapon that can break the Hollow Crown or steal it. The quiet between shifts is about four minutes long.",
    ],
    factions: [
      {
        name: "Ember Pact",
        want: "Forge a weapon that can break the Hollow Crown—or steal it.",
        href: "/world/ember_pact",
      },
    ],
    landmarks: [
      { name: "The third hook", detail: "Where the blade hangs while the glass is still cooling." },
      { name: "The side door", detail: "Still swinging when the shift bell starts." },
      { name: "The gantry", detail: "A high walk with a clear view of the hall and nowhere soft to land." },
    ],
    companion: {
      id: "daren_ember",
      name: "Daren Coalhand",
      role: "Emberforge smith-artificer",
    },
    related: [
      { href: "/play/coop-rpg", label: "Co-op RPG online" },
      { href: "/world/emberforge", label: "Emberforge" },
      { href: "/world/daren_ember", label: "Daren Coalhand" },
      { href: "/world/ember_pact", label: "Ember Pact" },
      { href: "/world/ashen-frontier", label: "The Ashen Frontier" },
      { href: "/world/sunken-court", label: "The Sunken Court" },
      { href: "/worlds", label: "All of Eldoria" },
    ],
  },
  {
    slug: "blackmere-castle",
    scenarioId: "blackmere-castle",
    playSlug: "fantasy-romance",
    playLabel: "Fantasy romance",
    regionId: "frosthold",
    regionHref: "/world/frosthold",
    title: "Blackmere Castle",
    kicker: "A winter feast",
    summary:
      "A frost-bound keep in Frosthold, a winter feast, and a knight who will not drink to the host.",
    ctaLabel: "Begin Your Story in Blackmere Castle",
    history: [
      "Frosthold writes honour in frostbite and wolf-oaths. Blackmere Castle is the keep that still sets a second cup for a guest the hall has not named.",
      "Theron Ashvein is an exile knight, clipped and slow to trust, who wants his name back from a false accusation. The winter toast ties every cup to the host. Staying, leaving, or asking the steward each costs something before the doors boom.",
    ],
    factions: [
      {
        name: "The winter hall",
        want: "A toast that ties every guest to the host before the snow thickens.",
      },
    ],
    landmarks: [
      { name: "The tall windows", detail: "Snow ticks the glass through the whole feast." },
      { name: "The winter table", detail: "A second cup, already poured, at a place with no name card." },
      { name: "The hall doors", detail: "They boom once when the toast is about to start." },
    ],
    companion: {
      id: "theron_frosthold",
      name: "Theron Ashvein",
      role: "Frosthold exile knight",
    },
    related: [
      { href: "/play/fantasy-romance", label: "Fantasy romance" },
      { href: "/world/frosthold", label: "Frosthold" },
      { href: "/world/theron_frosthold", label: "Theron Ashvein" },
      { href: "/world/sunken-court", label: "The Sunken Court" },
      { href: "/world/ashen-frontier", label: "The Ashen Frontier" },
      { href: "/worlds", label: "All of Eldoria" },
    ],
  },
  {
    slug: "starfall-academy",
    scenarioId: "starfall-academy",
    playSlug: "solo-rpg",
    playLabel: "Solo tabletop RPG",
    regionId: "silvergale",
    regionHref: "/world/silvergale",
    title: "Starfall Academy",
    kicker: "A school of memory",
    summary:
      "A moonlit academy in Silvergale where the enrollment book already holds a name in the wrong hand.",
    ctaLabel: "Begin Your Story in Starfall Academy",
    history: [
      "Silvergale's groves are moon-silver, and old vows still bind elf and mortal. Starfall Academy keeps its memory the way other schools keep silver: under lock, under moon, under a curfew bell.",
      "Lyra Moonwhisper, a Silver Concord archivist, wants a stolen memory-vault shard returned. On the first night the enrollment book has a signature no student wrote. The stacks are the room to reach before the bell finishes.",
    ],
    factions: [
      {
        name: "Silver Concord",
        want: "Restore elven memory-vaults before mortal kings rewrite the world.",
        href: "/world/silver_concord",
      },
    ],
    landmarks: [
      { name: "The frost court", detail: "Lanterns drift here while students cross between classes." },
      { name: "The enrollment book", detail: "It closes on fingers, gentle and sudden." },
      { name: "The stacks", detail: "Where the records are supposed to agree with the book." },
    ],
    companion: {
      id: "lyra_silvergale",
      name: "Lyra Moonwhisper",
      role: "Silver Concord archivist",
    },
    related: [
      { href: "/play/solo-rpg", label: "Solo tabletop RPG" },
      { href: "/world/silvergale", label: "Silvergale" },
      { href: "/world/lyra_silvergale", label: "Lyra Moonwhisper" },
      { href: "/world/silver_concord", label: "Silver Concord" },
      { href: "/world/briarwood-mystery", label: "The Briarwood" },
      { href: "/world/sunken-court", label: "The Sunken Court" },
      { href: "/worlds", label: "All of Eldoria" },
    ],
  },
  {
    slug: "briarwood-mystery",
    scenarioId: "briarwood-mystery",
    playSlug: "cozy-fantasy",
    playLabel: "Cozy fantasy",
    regionId: "rivervale",
    regionHref: "/world/rivervale",
    title: "The Briarwood",
    kicker: "A warm tavern mystery",
    summary:
      "A warm tavern in Rivervale, a stool saved for a regular who did not come back, and cider that is still warm.",
    ctaLabel: "Begin Your Story in the Briarwood",
    history: [
      "Rivervale is a lantern-lit crossroads. Merchants whisper on the bridges, and the cider cellars hear more than they repeat.",
      "The Briarwood keeps one stool empty and one cider poured. Kael Thornmantle works the bar, low-voiced and watchful, and wants to pay a debt without selling his family's inn. The yard, the door, and the stool are the whole mystery of the first night.",
    ],
    factions: [
      {
        name: "The Briarwood regulars",
        want: "Keep the stool, the cider, and one more quiet evening.",
      },
    ],
    landmarks: [
      { name: "The empty stool", detail: "Saved, and still warm, for someone who did not come back." },
      { name: "The windows", detail: "Rain beads on the glass and hides the road." },
      { name: "The yard", detail: "Where the horse is supposed to be fed every night." },
    ],
    companion: {
      id: "kael_rivervale",
      name: "Kael Thornmantle",
      role: "Rivervale innkeeper's son turned smuggler",
    },
    related: [
      { href: "/play/cozy-fantasy", label: "Cozy fantasy" },
      { href: "/world/rivervale", label: "Rivervale" },
      { href: "/world/kael_rivervale", label: "Kael Thornmantle" },
      { href: "/world/starfall-academy", label: "Starfall Academy" },
      { href: "/world/blackmere-castle", label: "Blackmere Castle" },
      { href: "/worlds", label: "All of Eldoria" },
    ],
  },
  {
    slug: "ashen-frontier",
    scenarioId: "ashen-frontier",
    playSlug: "dark-fantasy",
    playLabel: "Dark fantasy",
    regionId: "ashbound_marches",
    regionHref: "/world/ashbound_marches",
    title: "The Ashen Frontier",
    kicker: "A burned border road",
    summary:
      "A burned mile of the Ashbound Marches, two sets of tracks, and a storm that will bury both before dark.",
    ctaLabel: "Begin Your Story in the Ashen Frontier",
    history: [
      "The Ashbound Marches are border badlands. Mercenary companies camp where the mile is still warm, and a treaty lasts about as long as the weather.",
      "Commander Venn reads tracks for a living. She wants the next contract and a company that is still standing at dawn. East is village smoke. West is her company. The rocks are the only third choice, and the storm does not take orders.",
    ],
    factions: [
      {
        name: "Ashbound Companies",
        want: "Profit from war; sell blades to whoever pays—and sometimes to both sides.",
        href: "/world/ashbound_companies",
      },
    ],
    landmarks: [
      { name: "The burned mile", detail: "Ash that is still warm underfoot." },
      { name: "The ridge", detail: "Thunder answers from here before the road does." },
      { name: "The rocks", detail: "The only shelter that is not a direction." },
    ],
    companion: {
      id: "commander_ash",
      name: "Commander Venn",
      role: "Ashbound mercenary captain",
    },
    related: [
      { href: "/play/dark-fantasy", label: "Dark fantasy" },
      { href: "/world/ashbound_marches", label: "The Ashbound Marches" },
      { href: "/world/commander_ash", label: "Commander Venn" },
      { href: "/world/ashbound_companies", label: "Ashbound Companies" },
      { href: "/world/ironspire-heist", label: "Ironspire" },
      { href: "/world/blackmere-castle", label: "Blackmere Castle" },
      { href: "/worlds", label: "All of Eldoria" },
    ],
  },
]

export function worldRealmBySlug(slug: string): WorldRealm | undefined {
  return WORLD_REALMS.find((realm) => realm.slug === slug)
}

export function worldRealmByRegionId(regionId: string): WorldRealm | undefined {
  return WORLD_REALMS.find((realm) => realm.regionId === regionId)
}

export function worldRealmPaths(): string[] {
  return WORLD_REALMS.map((realm) => `/world/${realm.slug}`)
}
