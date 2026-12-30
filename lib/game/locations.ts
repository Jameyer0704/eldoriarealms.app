import type { NpcEventKind, RomanceStage } from "@/lib/game/bonds/types"
import type { ExploreCondition } from "@/lib/game/explore/schema"
import type { TimeOfDay } from "@/lib/game/world-clock"
import { toCanonical, toLegacy } from "@/lib/game/location-id"

export type LocationId =
  | "loc_harbor_docks"
  | "loc_lantern_lark"
  | "loc_moon_garden"
  | "loc_tide_observatory"
  | "loc_salt_market"
  | "loc_maren_manor"
  | "loc_moonpetal_grove"
  | "loc_salt_archive"
  | "loc_harbor_vaults"
  | "loc_ysras_cove"
  | "loc_nerissa_reef_shrine"
  | "loc_lantern_bridge"
  | "loc_tarnished_flagon"
  | "loc_cider_cellar"
  | "loc_rivervale_quays"
  | "loc_rivervale_priory"
  | "loc_hesk_orchard"

export type QuestFlag = string

export interface Exit {
  to: LocationId
  label: string
  turns: 0 | 1
  lockedUntil?: QuestFlag
  hidden?: boolean
  revealFlag?: QuestFlag
  alsoRevealWhen?: ExploreCondition
}

export type RoomEffect =
  | { type: "reveal_exit"; exitTo: LocationId }
  | { type: "grant_item"; itemId: string }
  | { type: "bond"; npcId: string; kind: NpcEventKind | string }
  | { type: "quest"; questId: string; objectiveId: string }
  | { type: "advance_time" }
  | { type: "narrate" }

export interface RoomAction {
  id: string
  label: string
  hint?: string
  requires?: QuestFlag | { itemId: string }
  once?: boolean
  effect: RoomEffect
}

export interface Room {
  id: string
  name: string
  atmosphere: Partial<Record<TimeOfDay, string>>
  actions: RoomAction[]
}

export interface ScheduledPresence {
  npcId: string
  absentWhenFlag?: QuestFlag
  requiresMinStage?: RomanceStage
}

export interface LocationDef {
  id: LocationId
  name: string
  aliases: string[]
  kind: "docks" | "tavern" | "courtyard" | "manor" | "grove" | "tower" | "market" | "archive" | "court" | "vault" | "cove"
  hidden?: boolean
  stop?: string
  rooms: Room[]
  exits: Exit[]
  presence: Partial<Record<TimeOfDay, ScheduledPresence[]>>
  artKey: string
  atmosphereDay: string
  atmosphereNight: string
}

export const SAVED_HARBOR_DOCKS_NAME = "Lantern Quay"

export const NPC_DISPLAY_NAMES: Record<string, string> = {
  ysra_venn: "Ysra Venn",
  orren_vale: "Orren Vale",
  miri_lark: "Miri",
  cael_maren: "Lord Cael Maren",
  mara: "Mara",
}

export function npcDisplayName(npcId: string): string {
  return NPC_DISPLAY_NAMES[npcId] ?? npcId.replace(/_/g, " ")
}

const atm = (day: string, night: string): Partial<Record<TimeOfDay, string>> => ({
  dawn: day,
  morning: day,
  afternoon: day,
  dusk: night,
  night: night,
})

export const LOCATIONS: readonly LocationDef[] = [
  {
    id: "loc_harbor_docks",
    name: "Harbor Docks",
    aliases: ["Lantern Quay", "Harbor Docks", "harbour docks", "the quay", "the docks"],
    kind: "docks",
    stop: "Lantern Quay",
    artKey: "harbor_docks",
    atmosphereDay:
      "Rope creaks on the pilings and gulls argue over the tide register. Salt wind carries honey smoke from the tavern uphill.",
    atmosphereNight:
      "Blue ferry lamps cut narrow paths across black water. The quay empties except for footsteps that stop when you look up.",
    rooms: [
      {
        id: "pier",
        name: "Pier",
        atmosphere: atm(
          "Twelve names on the tide register blur when the harbor mist lifts.",
          "Ferry bells count a rhythm no captain claims.",
        ),
        actions: [
          { id: "read_register", label: "Read the tide register", effect: { type: "narrate" } },
          { id: "watch_ferries", label: "Watch the ferries", effect: { type: "narrate" } },
        ],
      },
      {
        id: "ferry_deck",
        name: "Ferry deck",
        atmosphere: atm(
          "Ysra’s ferry smells of wet rope and pear blossom soap.",
          "Deck planks shine like wet glass under the lamps.",
        ),
        actions: [
          { id: "board_ferry", label: "Board Ysra's ferry", effect: { type: "narrate" } },
        ],
      },
      {
        id: "under_pier",
        name: "Under the pier",
        atmosphere: atm(
          "Tide curls through the pilings, leaving beads of glass in the sand.",
          "Dark water taps the posts like someone testing if you are still listening.",
        ),
        actions: [
          {
            id: "search_pilings",
            label: "Search the pilings",
            once: true,
            effect: { type: "grant_item", itemId: "i_salt_glass_bead" },
          },
        ],
      },
    ],
    exits: [
      { to: "loc_lantern_lark", label: "The Lantern & Lark", turns: 0 },
      { to: "loc_lantern_bridge", label: "The Lantern Bridge", turns: 1, lockedUntil: "chapter_2_complete" },
      { to: "loc_moon_garden", label: "Moon Garden", turns: 1 },
      { to: "loc_tide_observatory", label: "Tide Observatory", turns: 1 },
      { to: "loc_salt_market", label: "Salt Market", turns: 0 },
      {
        to: "loc_harbor_vaults",
        label: "Harbor Vaults",
        turns: 1,
        hidden: true,
        revealFlag: "archive_key",
        alsoRevealWhen: {
          any: [
            { hasItem: "archive-key" },
            { questStep: { questId: "q-harbor-names-that-fade", stepId: "vane-ambush" } },
          ],
        },
      },
      {
        to: "loc_ysras_cove",
        label: "Ysra's Cove",
        turns: 1,
        hidden: true,
        revealFlag: "ysra_cove_unlocked",
      },
      {
        to: "loc_nerissa_reef_shrine",
        label: "Reef Shrine Cove",
        turns: 1,
        hidden: true,
        revealFlag: "q-harbor-nerissa-salt-gold:outwit-crown-divers",
      },
    ],
    presence: {
      dawn: [{ npcId: "ysra_venn" }],
      morning: [{ npcId: "ysra_venn" }],
      afternoon: [{ npcId: "ysra_venn" }],
      dusk: [{ npcId: "ysra_venn" }, { npcId: "orren_vale" }],
      night: [{ npcId: "orren_vale" }],
    },
  },
  {
    id: "loc_lantern_lark",
    name: "The Lantern & Lark",
    aliases: ["Lantern & Lark", "The Lantern and Lark", "the tavern", "the bar"],
    kind: "tavern",
    stop: "The Lantern & Lark",
    artKey: "lantern_lark",
    atmosphereDay:
      "Honey cakes steam behind the bar while dockhands trade rumors at low tables. Miri watches the door as if guests might walk in from yesterday.",
    atmosphereNight:
      "A lark-shaped lantern throws soft gold across empty stools. Someone left a guest book open to a page that should not exist.",
    rooms: [
      {
        id: "taproom",
        name: "Taproom",
        atmosphere: atm(
          "Polished brass and cider sweetness fight the harbor cold at the door.",
          "The hearth breathes slower once the night crowd thins.",
        ),
        actions: [
          { id: "read_guest_book", label: "Read the guest book", effect: { type: "narrate" } },
          { id: "buy_honey_cakes", label: "Buy honey cakes", effect: { type: "grant_item", itemId: "i_honey_cakes" } },
          { id: "ask_miri", label: "Ask Miri about yesterday", effect: { type: "narrate" } },
        ],
      },
      {
        id: "upstairs",
        name: "Upstairs rooms",
        atmosphere: atm(
          "Narrow stairs creak with tired travelers folding their cloaks.",
          "A single candle burns in the hall, steady as a held breath.",
        ),
        actions: [
          { id: "rest_upstairs", label: "Rest", effect: { type: "advance_time" } },
        ],
      },
      {
        id: "cellar",
        name: "Cellar",
        atmosphere: atm(
          "Crate stacks hide more than ale — salt-stiff letters wedged in the gaps.",
          "Cool stone and casks swallow footsteps whole.",
        ),
        actions: [{ id: "search_cellar", label: "Search the crates", effect: { type: "narrate" } }],
      },
    ],
    exits: [
      { to: "loc_harbor_docks", label: "Harbor Docks", turns: 0 },
      { to: "loc_salt_market", label: "Salt Market", turns: 0 },
    ],
    presence: {
      dawn: [{ npcId: "miri_lark" }],
      morning: [{ npcId: "miri_lark" }],
      afternoon: [{ npcId: "miri_lark" }],
      dusk: [{ npcId: "miri_lark" }, { npcId: "cael_maren" }],
      night: [{ npcId: "miri_lark" }],
    },
  },
  {
    id: "loc_moon_garden",
    name: "Moon Garden",
    aliases: ["Moon Garden", "the garden", "bell garden"],
    kind: "courtyard",
    stop: "Moon Garden",
    artKey: "moon_garden",
    atmosphereDay:
      "Pear trees hold white blossoms against the bell tower’s shadow. Gravel paths remember every hesitant step.",
    atmosphereNight:
      "Pear blossoms drift over the garden wall, and the bell tower throws a long blue shadow across the path. Someone has left a lantern burning on the stair.",
    rooms: [
      {
        id: "pear_walk",
        name: "Pear walk",
        atmosphere: atm(
          "Fallen petals lace the path where couples pretend they came for the view.",
          "Night air sweetens around the oldest tree.",
        ),
        actions: [
          { id: "sit_pear_tree", label: "Sit by the pear tree", effect: { type: "narrate" } },
          {
            id: "pick_blossom",
            label: "Pick a pear blossom",
            once: true,
            effect: { type: "grant_item", itemId: "i_pear_blossom_comb" },
          },
        ],
      },
      {
        id: "bell_stair",
        name: "Bell stair",
        atmosphere: atm(
          "Iron steps ring faintly when Mara climbs with her key.",
          "The bell rope hangs motionless while the tower still hums.",
        ),
        actions: [{ id: "climb_bell", label: "Climb to the bell", effect: { type: "narrate" } }],
      },
      {
        id: "garden_wall",
        name: "Garden wall",
        atmosphere: atm(
          "Ivy stitches stone gaps where a smaller path might hide.",
          "Moonlight catches torn leaves where someone passed through recently.",
        ),
        actions: [
          {
            id: "gap_ivy",
            label: "Look for a gap in the ivy",
            once: true,
            effect: { type: "reveal_exit", exitTo: "loc_moonpetal_grove" },
          },
        ],
      },
    ],
    exits: [
      { to: "loc_harbor_docks", label: "Harbor Docks", turns: 1 },
      { to: "loc_tide_observatory", label: "Tide Observatory", turns: 0 },
      {
        to: "loc_moonpetal_grove",
        label: "Moonpetal Grove",
        turns: 1,
        hidden: true,
        revealFlag: "grove_found",
      },
    ],
    presence: {
      dawn: [{ npcId: "mara" }],
      dusk: [{ npcId: "cael_maren" }],
      night: [
        { npcId: "orren_vale" },
        { npcId: "ysra_venn", requiresMinStage: "spark" },
      ],
    },
  },
  {
    id: "loc_tide_observatory",
    name: "Tide Observatory",
    aliases: ["Tide Observatory", "the observatory", "the tower"],
    kind: "tower",
    stop: "Tide Observatory",
    artKey: "tide_observatory",
    atmosphereDay:
      "Brass instruments tick in patient argument with the tide. Orren’s charts cover every table like a second sky.",
    atmosphereNight:
      "Starlight gathers on the dome glass while harbor lamps mirror below. Someone always seems to be one proof away from sleep.",
    rooms: [
      {
        id: "dome",
        name: "Dome",
        atmosphere: atm(
          "The lens catches dawn like a held coin.",
          "Reflected stars tremble on the harbor water through the glass.",
        ),
        actions: [
          { id: "look_lens", label: "Look through the lens", effect: { type: "narrate" } },
          { id: "check_charts", label: "Check the star charts", effect: { type: "narrate" } },
        ],
      },
      {
        id: "study",
        name: "Orren's study",
        atmosphere: atm(
          "Ink smells sharp beside tide-height notations in a precise hand.",
          "A single candle gutters over unfinished proofs.",
        ),
        actions: [{ id: "read_notes", label: "Read his notes", effect: { type: "narrate" } }],
      },
      {
        id: "balcony",
        name: "Balcony",
        atmosphere: atm(
          "Wind lifts your cloak while the whole harbor spreads below.",
          "Night makes the water a second chart no one admits they read.",
        ),
        actions: [{ id: "watch_harbor", label: "Watch the harbor", effect: { type: "narrate" } }],
      },
    ],
    exits: [
      { to: "loc_moon_garden", label: "Moon Garden", turns: 0 },
      { to: "loc_harbor_docks", label: "Harbor Docks", turns: 1 },
      { to: "loc_salt_archive", label: "Salt Archive", turns: 1 },
    ],
    presence: {
      dawn: [{ npcId: "orren_vale" }],
      morning: [{ npcId: "orren_vale" }],
      dusk: [{ npcId: "orren_vale" }],
      night: [{ npcId: "orren_vale" }],
    },
  },
  {
    id: "loc_salt_market",
    name: "Salt Market",
    aliases: ["Salt Market", "the market", "night market"],
    kind: "market",
    artKey: "salt_market",
    atmosphereDay:
      "Stalls sell rope charms, honey cakes, and rumors about names scrubbed from the register. Salt grits every plank.",
    atmosphereNight:
      "Night traders lantern their wares under awnings that flap like tired wings. The market keeps different promises after dusk.",
    rooms: [
      {
        id: "stalls",
        name: "Stalls",
        atmosphere: atm(
          "Bright cloth and brass trinkets crowd tables against the salt wind.",
          "Lantern smoke sweetens the air above haggled prices.",
        ),
        actions: [
          { id: "browse_gifts", label: "Browse gifts", effect: { type: "narrate" } },
          { id: "ask_erased_names", label: "Ask about the erased names", effect: { type: "narrate" } },
        ],
      },
      {
        id: "night_stalls",
        name: "Night stalls",
        atmosphere: atm(
          "The day crowd is gone; traders who prefer shadows set their tables.",
          "A brass star chart catches moonlight like a secret compass.",
        ),
        actions: [
          {
            id: "trade_star_chart",
            label: "Trade for the brass star chart",
            once: true,
            effect: { type: "grant_item", itemId: "i_brass_star_chart" },
          },
        ],
      },
    ],
    exits: [
      { to: "loc_harbor_docks", label: "Harbor Docks", turns: 0 },
      { to: "loc_lantern_lark", label: "The Lantern & Lark", turns: 0 },
      { to: "loc_maren_manor", label: "Maren Manor", turns: 1 },
    ],
    presence: {
      afternoon: [{ npcId: "miri_lark" }],
    },
  },
  {
    id: "loc_maren_manor",
    name: "Maren Manor",
    aliases: ["Maren Manor", "Lord Maren's manor", "the manor"],
    kind: "manor",
    artKey: "maren_manor",
    atmosphereDay:
      "Portraits follow you with polite suspicion while servants pretend not to listen. Court perfume cannot hide the ledger worry.",
    atmosphereNight:
      "Candles burn low along a gallery of faces who never rowed a ferry. Somewhere a garden door sticks in humid air.",
    rooms: [
      {
        id: "hall",
        name: "Hall",
        atmosphere: atm(
          "Marble and old roses greet guests who arrive with evidence or excuses.",
          "Footsteps sound louder than voices after midnight.",
        ),
        actions: [{ id: "ask_cael", label: "Ask for Lord Maren", effect: { type: "narrate" } }],
      },
      {
        id: "gallery",
        name: "Gallery",
        atmosphere: atm(
          "Oil paintings of Maren heirs lean like a family argument frozen in gilt.",
          "Glass glints on frames when lightning ghosts the windows.",
        ),
        actions: [{ id: "study_portraits", label: "Study the portraits", effect: { type: "narrate" } }],
      },
      {
        id: "library",
        name: "Library",
        atmosphere: atm(
          "Ledgers outweigh poetry on every shelf — this is a house that counts.",
          "A desk lamp pools gold on unbalanced columns of debt.",
        ),
        actions: [{ id: "search_ledgers", label: "Search the ledgers", effect: { type: "narrate" } }],
      },
      {
        id: "walled_garden",
        name: "Walled garden",
        atmosphere: atm(
          "Moonpetal vines lace the wall where a door should not be.",
          "Night blooms open like slow sparks against stone.",
        ),
        actions: [
          {
            id: "garden_door",
            label: "Find the garden door",
            once: true,
            effect: { type: "reveal_exit", exitTo: "loc_moonpetal_grove" },
          },
        ],
      },
    ],
    exits: [
      { to: "loc_salt_market", label: "Salt Market", turns: 1 },
      {
        to: "loc_moonpetal_grove",
        label: "Moonpetal Grove",
        turns: 1,
        hidden: true,
        revealFlag: "manor_garden_door",
      },
    ],
    presence: {
      dawn: [{ npcId: "cael_maren" }],
      morning: [{ npcId: "cael_maren" }],
      afternoon: [{ npcId: "cael_maren" }],
      night: [{ npcId: "cael_maren" }],
    },
  },
  {
    id: "loc_moonpetal_grove",
    name: "Moonpetal Grove",
    aliases: ["Moonpetal Grove", "the grove"],
    kind: "grove",
    artKey: "moonpetal_grove",
    atmosphereDay:
      "Moonpetal vines spill over roots that remember older songs than the harbor bell. Light arrives green and patient.",
    atmosphereNight:
      "A pool catches the moon whole, as if the sky wanted a private mirror. Footsteps stop at the clearing’s edge.",
    rooms: [
      {
        id: "clearing",
        name: "Clearing",
        atmosphere: atm(
          "Soft grass yields underfoot; someone often waits here at dusk.",
          "Crickets hold their breath when voices lower.",
        ),
        actions: [
          { id: "wait_clearing", label: "Wait for someone", effect: { type: "narrate" } },
          { id: "leave_keepsake", label: "Leave a keepsake", effect: { type: "narrate" } },
        ],
      },
      {
        id: "pool",
        name: "Pool",
        atmosphere: atm(
          "Still water reflects pear blossoms and whoever dares look long.",
          "Moonlight on the pool feels colder than the air.",
        ),
        actions: [{ id: "look_pool", label: "Look into the moonlit water", effect: { type: "narrate" } }],
      },
    ],
    exits: [
      { to: "loc_moon_garden", label: "Moon Garden", turns: 1 },
      { to: "loc_maren_manor", label: "Maren Manor", turns: 1 },
    ],
    presence: {
      dusk: [{ npcId: "ysra_venn", requiresMinStage: "friend" }],
      night: [{ npcId: "orren_vale", requiresMinStage: "friend" }],
    },
  },
  {
    id: "loc_salt_archive",
    name: "Salt Archive",
    aliases: ["Salt Archive", "the archive"],
    kind: "archive",
    stop: "Salt Archive",
    artKey: "salt_archive",
    atmosphereDay:
      "Paper smells of brine and strict hands. Tide records lean in towers that seem to listen.",
    atmosphereNight:
      "The reading room holds its breath after hours. Only the tide clock ticks, patient as guilt.",
    rooms: [
      {
        id: "reading_room",
        name: "Reading room",
        atmosphere: atm(
          "Loose sheets trace passengers the court swears it never erased.",
          "Lamps burn steady while names wait to be found again.",
        ),
        actions: [
          {
            id: "search_tide_records",
            label: "Search the tide records",
            effect: { type: "narrate" },
          },
        ],
      },
      {
        id: "sealed_stacks",
        name: "Sealed stacks",
        atmosphere: atm(
          "Iron chains cross aisles that hum when you breathe wrong.",
          "Locks drink light; whatever is behind them kept the harbor quiet.",
        ),
        actions: [
          {
            id: "sealed_search",
            label: "Search the sealed stacks",
            requires: "archive_key",
            effect: { type: "narrate" },
          },
        ],
      },
    ],
    exits: [{ to: "loc_tide_observatory", label: "Tide Observatory", turns: 1 }],
    presence: {},
  },
  // The three hidden rooms off the Docks have authored Explore hotspots.
  // Keep their return doors open even after the entrance condition changes.
  {
    id: "loc_harbor_vaults",
    name: "Harbor Vaults",
    aliases: ["Harbour Vaults"],
    kind: "vault",
    hidden: true,
    artKey: "harbor_vaults",
    atmosphereDay: "Below the quay, the vault smells of salt and old rope, and the floodgate winch waits to be turned.",
    atmosphereNight: "Dripping stone, cold iron and tidewater rising under the arches.",
    rooms: [{ id: "vault-floor", name: "Vault floor", atmosphere: {}, actions: [] }],
    exits: [{ to: "loc_harbor_docks", label: "Harbor Docks", turns: 1 }],
    presence: {},
  },
  {
    id: "loc_ysras_cove",
    name: "Ysra's Cove",
    aliases: [],
    kind: "cove",
    hidden: true,
    artKey: "ysras_cove",
    atmosphereDay: "Past the last channel marker, the rocks part on a cove no ferry route names.",
    atmosphereNight: "Still water, salt grass and a secret kept.",
    rooms: [{ id: "cove_shore", name: "Cove shore", atmosphere: {}, actions: [] }],
    exits: [{ to: "loc_harbor_docks", label: "Harbor Docks", turns: 1 }],
    presence: {},
  },
  {
    id: "loc_nerissa_reef_shrine",
    name: "The Reef Shrine Cove",
    aliases: [],
    kind: "cove",
    hidden: true,
    artKey: "nerissa_reef_shrine",
    atmosphereDay: "Past the harbor rocks, the water turns clear, and a coral shrine waits in a quiet cove.",
    atmosphereNight: "Clear tidewater, coral, moonlight on still water.",
    rooms: [{ id: "shrine-pool", name: "Shrine pool", atmosphere: {}, actions: [] }],
    exits: [{ to: "loc_harbor_docks", label: "Harbor Docks", turns: 1 }],
    presence: {},
  },
] as const

/** Rivervale rooms reused from authored batch-02 ids, names, and descriptions. */
export const RIVERVALE_LOCATIONS: readonly LocationDef[] = [
  {
    id: "loc_lantern_bridge",
    name: "The Lantern Bridge",
    aliases: ["Lantern Bridge", "the bridge"],
    kind: "docks",
    stop: "The Lantern Bridge",
    artKey: "lantern_bridge",
    atmosphereDay:
      "A stone bridge strung with lanterns that burn even at noon, with a toll house at its eastern end.",
    atmosphereNight: "Lanterns double in the black water, and the fog hides whoever waits at the far end.",
    rooms: [{ id: "bridge", name: "Bridge", atmosphere: {}, actions: [] }],
    exits: [
      { to: "loc_rivervale_quays", label: "Rivervale Quays", turns: 0 },
      { to: "loc_tarnished_flagon", label: "The Tarnished Flagon", turns: 0 },
      { to: "loc_rivervale_priory", label: "Rivervale Priory", turns: 1 },
      { to: "loc_harbor_docks", label: "Harbor Docks", turns: 1, lockedUntil: "chapter_2_complete" },
    ],
    presence: {},
  },
  {
    id: "loc_tarnished_flagon",
    name: "The Tarnished Flagon",
    aliases: ["Tarnished Flagon", "the Flagon"],
    kind: "tavern",
    stop: "The Tarnished Flagon",
    artKey: "tarnished_flagon",
    atmosphereDay:
      "Rivervale's riverside inn, warm with cider, gossip and a fire that never quite goes out.",
    atmosphereNight: "Apple cider, woodsmoke, low voices.",
    rooms: [{ id: "taproom", name: "Taproom", atmosphere: {}, actions: [] }],
    exits: [
      { to: "loc_lantern_bridge", label: "The Lantern Bridge", turns: 0 },
      { to: "loc_cider_cellar", label: "The Cider Cellar", turns: 0 },
      { to: "loc_rivervale_quays", label: "Rivervale Quays", turns: 0 },
      { to: "loc_hesk_orchard", label: "Hesk Orchard", turns: 1 },
    ],
    presence: {},
  },
  {
    id: "loc_cider_cellar",
    name: "The Cider Cellar",
    aliases: ["Cider Cellar"],
    kind: "vault",
    stop: "The Cider Cellar",
    artKey: "cider_cellar",
    atmosphereDay:
      "Vaulted cellars beneath the Tarnished Flagon, where cider ages and other things are kept.",
    atmosphereNight: "Cool stone, sweet cider, candle smoke.",
    rooms: [{ id: "cellar", name: "Cellar", atmosphere: {}, actions: [] }],
    exits: [
      { to: "loc_tarnished_flagon", label: "The Tarnished Flagon", turns: 0 },
      {
        to: "loc_rivervale_quays",
        label: "Rivervale Quays",
        turns: 1,
        hidden: true,
        revealFlag: "cellar_river_door",
      },
    ],
    presence: {},
  },
  {
    id: "loc_rivervale_quays",
    name: "Rivervale Quays",
    aliases: ["the quays"],
    kind: "docks",
    stop: "Rivervale Quays",
    artKey: "rivervale_quays",
    atmosphereDay: "Working quays below the bridge, crowded with barges, cider crates and rope.",
    atmosphereNight: "Wet rope, tar, apples, river fog.",
    rooms: [{ id: "quay", name: "Quay", atmosphere: {}, actions: [] }],
    exits: [
      { to: "loc_lantern_bridge", label: "The Lantern Bridge", turns: 0 },
      { to: "loc_tarnished_flagon", label: "The Tarnished Flagon", turns: 0 },
      { to: "loc_hesk_orchard", label: "Hesk Orchard", turns: 1 },
    ],
    presence: {},
  },
  {
    id: "loc_rivervale_priory",
    name: "Rivervale Priory",
    aliases: ["the priory"],
    kind: "archive",
    stop: "Rivervale Priory",
    artKey: "rivervale_priory",
    atmosphereDay: "An old priory above the river where the Lantern Treaty was copied and kept.",
    atmosphereNight: "Candle wax, old vellum, river damp.",
    rooms: [{ id: "cloister", name: "Cloister", atmosphere: {}, actions: [] }],
    exits: [{ to: "loc_lantern_bridge", label: "The Lantern Bridge", turns: 1 }],
    presence: {},
  },
  {
    id: "loc_hesk_orchard",
    name: "Hesk Orchard",
    aliases: ["the orchard"],
    kind: "grove",
    stop: "Hesk Orchard",
    artKey: "hesk_orchard",
    atmosphereDay: "Gran Hesk's apple orchard sloping down to the river above the Flagon.",
    atmosphereNight: "Apples, wet grass, woodsmoke.",
    rooms: [{ id: "orchard", name: "Orchard", atmosphere: {}, actions: [] }],
    exits: [
      { to: "loc_tarnished_flagon", label: "The Tarnished Flagon", turns: 1 },
      { to: "loc_rivervale_quays", label: "Rivervale Quays", turns: 1 },
    ],
    presence: {},
  },
]

export const GRAPH_LOCATIONS: readonly LocationDef[] = [...LOCATIONS, ...RIVERVALE_LOCATIONS]

const byId = new Map(GRAPH_LOCATIONS.map((loc) => [loc.id, loc]))

export function locationById(id: LocationId): LocationDef {
  const legacy = toLegacy(id)
  const loc =
    byId.get(id) ??
    (legacy ? byId.get(legacy as LocationId) : undefined) ??
    byId.get((resolveLocationId(id) ?? "") as LocationId)
  if (!loc) throw new Error(`Unknown location: ${id}`)
  return loc
}

const locationKey = (value: string) =>
  value.trim().toLowerCase().replace(/^the\s+/, "").replace(/[’‘]/g, "'")

/** Travel commands need an exact destination. Saved prose can use the looser resolver below. */
export function exactLocation(raw: string): LocationDef | undefined {
  const key = locationKey(raw)
  if (key.startsWith("loc_") || key.startsWith("loc-")) {
    const legacy = toLegacy(key)
    return legacy ? GRAPH_LOCATIONS.find((loc) => loc.id === legacy) : undefined
  }
  return GRAPH_LOCATIONS.find((loc) =>
    locationKey(loc.name) === key ||
    (loc.stop && locationKey(loc.stop) === key) ||
    loc.aliases.some((alias) => locationKey(alias) === key),
  )
}

/** Region ids and region names resolve to that region's travel hub. */
function regionHubLocationId(raw: string): LocationId | undefined {
  const key = locationKey(raw).replace(/[\s-]+/g, "_")
  if (key === "rivervale" || key === "loc_rivervale") return "loc_lantern_bridge"
  // Region-qualified Rivervale prose ("Rivervale — the Briarwood", "Rivervale — the
  // village green") names the region, not a room; land it on the Rivervale hub.
  if (/^rivervale\s*[—–-]\s*\S/.test(locationKey(raw))) return "loc_lantern_bridge"
  if (key === "harbor_estuary") return "loc_harbor_docks"
  return undefined
}

export function resolveLocationId(raw: string | null | undefined): LocationId | undefined {
  if (!raw) return undefined
  const legacy = toLegacy(raw)
  if (legacy && byId.has(legacy as LocationId)) return legacy as LocationId
  const road = toCanonical(raw)
  if (road && road.endsWith("-road") && !road.startsWith("loc-")) return road as LocationId
  const exact = exactLocation(raw)
  if (exact) return exact.id
  const hub = regionHubLocationId(raw)
  if (hub) return hub
  const norm = locationKey(raw)
  if (/^(?:harbou?r )?docks?|lantern quay$/.test(norm)) return "loc_harbor_docks"
  if (/lantern (?:&|and) lark/.test(norm)) return "loc_lantern_lark"
  if (/moon garden/.test(norm)) return "loc_moon_garden"
  if (/tide observatory|observatory/.test(norm)) return "loc_tide_observatory"
  if (/salt market/.test(norm)) return "loc_salt_market"
  if (/maren manor/.test(norm)) return "loc_maren_manor"
  if (/moonpetal grove/.test(norm)) return "loc_moonpetal_grove"
  if (/salt archive/.test(norm)) return "loc_salt_archive"
  if (/lantern bridge/.test(norm)) return "loc_lantern_bridge"
  if (/tarnished flagon/.test(norm)) return "loc_tarnished_flagon"
  if (/cider cellar/.test(norm)) return "loc_cider_cellar"
  if (/rivervale quays/.test(norm)) return "loc_rivervale_quays"
  if (/rivervale priory/.test(norm)) return "loc_rivervale_priory"
  if (/hesk orchard/.test(norm)) return "loc_hesk_orchard"
  return undefined
}

export function atmosphereForLocation(loc: LocationDef, time: TimeOfDay): string {
  const room = loc.rooms[0]
  const roomLine = room?.atmosphere[time] ?? room?.atmosphere.dawn
  if (roomLine) return roomLine
  return time === "dusk" || time === "night" ? loc.atmosphereNight : loc.atmosphereDay
}

export function primaryRoom(loc: LocationDef): Room {
  return loc.rooms[0]!
}
