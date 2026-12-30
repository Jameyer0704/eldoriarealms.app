import type { LibraryNpc } from "@/lib/content/library"
import type { CastNpcDefinition } from "@/lib/world/npc-cast"
import { castNpcDefinitions, ELDORIA_NPC_CAST } from "@/lib/world/npc-cast"

/** 40 library NPCs beyond the Eldoria cast. */
export const NPCS: LibraryNpc[] = [
  {
    kind: "npc",
    id: "eldan_miller",
    name: "Eldan Millwright",
    sensory: "Mill dust coats his cuffs like a second shirt.",
    mechanical: "Keep the wheel turning without selling to smugglers.",
    regionId: "rivervale",
    bondId: "eldan_miller",
    voice: "gruff, flour-dusted, quick hands",
    want: "Keep the wheel turning without selling to smugglers.",
    gender: "man"
  },
  {
    kind: "npc",
    id: "nella_ferry",
    name: "Nella Ferry",
    sensory: "Tar smoke stays in her braid after dawn runs.",
    mechanical: "Buy a new bell before the fog wins.",
    regionId: "rivervale",
    bondId: "nella_ferry",
    voice: "dry humor, rope-burned palms",
    want: "Buy a new bell before the fog wins.",
    gender: "woman"
  },
  {
    kind: "npc",
    id: "bran_toll",
    name: "Bran Toller",
    sensory: "Wax under his nails from counting candles, not coins.",
    mechanical: "Catch whoever is shaving names off toll ledgers.",
    regionId: "rivervale",
    bondId: "bran_toll",
    voice: "sleepy, exact with coins",
    want: "Catch whoever is shaving names off toll ledgers.",
    gender: "man"
  },
  {
    kind: "npc",
    id: "ivy_cellar",
    name: "Ivy Cellarhand",
    sensory: "Apple sweetness clings to her knuckles after racking.",
    mechanical: "Learn which barrel hid letters last moon.",
    regionId: "rivervale",
    bondId: "ivy_cellar",
    voice: "soft-footed, sharp ears",
    want: "Learn which barrel hid letters last moon.",
    gender: "woman"
  },
  {
    kind: "npc",
    id: "osten_quay",
    name: "Osten Quay",
    sensory: "River chill lives in the crease of his dock coat.",
    mechanical: "Prove Thornmantle did not sink the barge.",
    regionId: "rivervale",
    bondId: "osten_quay",
    voice: "loud, loyal to crews",
    want: "Prove Thornmantle did not sink the barge.",
    gender: "man"
  },
  {
    kind: "npc",
    id: "sel_harp",
    name: "Sel Harpoon",
    sensory: "Salt and cider mix on their gloves after night runs.",
    mechanical: "Map where the river hides ledges at low tide.",
    regionId: "rivervale",
    bondId: "sel_harp",
    voice: "patient, watches current",
    want: "Map where the river hides ledges at low tide.",
    gender: "enby"
  },
  {
    kind: "npc",
    id: "corin_fan",
    name: "Corin Fanwright",
    sensory: "Ivory dust powders his cuffs after gallery fittings.",
    mechanical: "Repair a fan that will not lie about its owner.",
    regionId: "llerivalen",
    bondId: "corin_fan",
    voice: "precise, ink-smudged knuckles",
    want: "Repair a fan that will not lie about its owner.",
    gender: "man"
  },
  {
    kind: "npc",
    id: "maeve_debt",
    name: "Maeve Debtscribe",
    sensory: "Perfume cannot mask ink on her cuticle line.",
    mechanical: "Copy a debt slate before the Crown drinks it.",
    regionId: "llerivalen",
    bondId: "maeve_debt",
    voice: "soft voice, iron memory",
    want: "Copy a debt slate before the Crown drinks it.",
    gender: "woman"
  },
  {
    kind: "npc",
    id: "luc_mask",
    name: "Lucian Maskbroker",
    sensory: "Mirror polish ghosts the tips of his boots.",
    mechanical: "Return a mask that remembers the wrong face.",
    regionId: "llerivalen",
    bondId: "luc_mask",
    voice: "smiling, never first to speak",
    want: "Return a mask that remembers the wrong face.",
    gender: "man"
  },
  {
    kind: "npc",
    id: "petra_gallery",
    name: "Petra Gallery",
    sensory: "Marble dust rings her tea cup each morning.",
    mechanical: "Hang a tapestry that shows who laughed late.",
    regionId: "llerivalen",
    bondId: "petra_gallery",
    voice: "bright, tired eyes",
    want: "Hang a tapestry that shows who laughed late.",
    gender: "woman"
  },
  {
    kind: "npc",
    id: "vio_chair",
    name: "Vio Chairkeeper",
    sensory: "Velvet fibers catch on their silver cufflinks.",
    mechanical: "Learn whose chair was left as a message.",
    regionId: "llerivalen",
    bondId: "vio_chair",
    voice: "still, watchful posture",
    want: "Learn whose chair was left as a message.",
    gender: "enby"
  },
  {
    kind: "npc",
    id: "ren_promenade",
    name: "Ren Promenade",
    sensory: "Cobble grit scrapes the soles of his dance shoes.",
    mechanical: "Escort a guest who owes more than favours.",
    regionId: "llerivalen",
    bondId: "ren_promenade",
    voice: "quick wit, slower trust",
    want: "Escort a guest who owes more than favours.",
    gender: "man"
  },
  {
    kind: "npc",
    id: "tamsin_pilot",
    name: "Tamsin Pilot",
    sensory: "Brine crusts her eyelashes after dawn watches.",
    mechanical: "Chart a fog channel the Concord will honor.",
    regionId: "silvergale",
    bondId: "tamsin_pilot",
    voice: "wind-chapped, steady voice",
    want: "Chart a fog channel the Concord will honor.",
    gender: "woman"
  },
  {
    kind: "npc",
    id: "cade_arch",
    name: "Cade Archivist",
    sensory: "Paper cuts stripe his thumb like tide marks.",
    mechanical: "Recover a page torn from a vault index.",
    regionId: "silvergale",
    bondId: "cade_arch",
    voice: "gentle, fierce about pages",
    want: "Recover a page torn from a vault index.",
    gender: "man"
  },
  {
    kind: "npc",
    id: "oriel_harbor",
    name: "Oriel Harbor",
    sensory: "Rope oil shines on their knuckles like shellac.",
    mechanical: "Find who swapped the harbor bell clapper.",
    regionId: "silvergale",
    bondId: "oriel_harbor",
    voice: "brisk, whistle-ready",
    want: "Find who swapped the harbor bell clapper.",
    gender: "enby"
  },
  {
    kind: "npc",
    id: "mira_tide",
    name: "Mira Tide",
    sensory: "Sea glass chips flash in the braid at her nape.",
    mechanical: "Read a tide glass before the next squall.",
    regionId: "silvergale",
    bondId: "mira_tide",
    voice: "quiet, listens to waves",
    want: "Read a tide glass before the next squall.",
    gender: "woman"
  },
  {
    kind: "npc",
    id: "jon_coil",
    name: "Jon Coil",
    sensory: "Tar heat still rises from his shoulder patch.",
    mechanical: "Pay a debt to the ropewalk without chains.",
    regionId: "silvergale",
    bondId: "jon_coil",
    voice: "grinning, superstitious",
    want: "Pay a debt to the ropewalk without chains.",
    gender: "man"
  },
  {
    kind: "npc",
    id: "lys_salt",
    name: "Lys Salt",
    sensory: "Salt pans whiten the hem of her skirt daily.",
    mechanical: "Feed pilots without picking a Concord side.",
    regionId: "silvergale",
    bondId: "lys_salt",
    voice: "sharp, generous with soup",
    want: "Feed pilots without picking a Concord side.",
    gender: "woman"
  },
  {
    kind: "npc",
    id: "greta_rime",
    name: "Greta Rime",
    sensory: "Frost needles her eyebrows before first light.",
    mechanical: "Shelter exiles without forging false oaths.",
    regionId: "frosthold",
    bondId: "greta_rime",
    voice: "blunt, coffeepot always on",
    want: "Shelter exiles without forging false oaths.",
    gender: "woman"
  },
  {
    kind: "npc",
    id: "ivar_honor",
    name: "Ivar Honor",
    sensory: "Ash smear marks where his gauntlet gripped stone.",
    mechanical: "Clear a name scratched from the ice wall.",
    regionId: "frosthold",
    bondId: "ivar_honor",
    voice: "slow speech, fast blade",
    want: "Clear a name scratched from the ice wall.",
    gender: "man"
  },
  {
    kind: "npc",
    id: "signe_ice",
    name: "Signe Ice",
    sensory: "Glacier milk drips from her pole pick each dusk.",
    mechanical: "Mark safe holes on the glacier dance floor.",
    regionId: "frosthold",
    bondId: "signe_ice",
    voice: "laughs once, means it",
    want: "Mark safe holes on the glacier dance floor.",
    gender: "woman"
  },
  {
    kind: "npc",
    id: "hal_exile",
    name: "Hal Exile",
    sensory: "Exile brand scent lingers in wool despite snow.",
    mechanical: "Carry a pardon that cannot be frozen shut.",
    regionId: "frosthold",
    bondId: "hal_exile",
    voice: "tired eyes, straight back",
    want: "Carry a pardon that cannot be frozen shut.",
    gender: "man"
  },
  {
    kind: "npc",
    id: "yor_snare",
    name: "Yor Snare",
    sensory: "Snow mute makes their voice sound far away.",
    mechanical: "Snare rabbits without snaring refugees.",
    regionId: "frosthold",
    bondId: "yor_snare",
    voice: "patient trapper, soft boots",
    want: "Snare rabbits without snaring refugees.",
    gender: "enby"
  },
  {
    kind: "npc",
    id: "unn_wolf",
    name: "Unn Wolf",
    sensory: "Wolf tooth clicks against her cup when she drinks.",
    mechanical: "Lead a patrol that will not burn villages.",
    regionId: "frosthold",
    bondId: "unn_wolf",
    voice: "feral calm, scarred cheek",
    want: "Lead a patrol that will not burn villages.",
    gender: "woman"
  },
  {
    kind: "npc",
    id: "pella_slag",
    name: "Pella Slag",
    sensory: "Slag glitter freckles her cheeks after shifts.",
    mechanical: "Finish a rivet line before the pact claims it.",
    regionId: "emberforge",
    bondId: "pella_slag",
    voice: "soot smile, steady hammer",
    want: "Finish a rivet line before the pact claims it.",
    gender: "woman"
  },
  {
    kind: "npc",
    id: "torin_flux",
    name: "Torin Flux",
    sensory: "Flux resin scents his beard after late pours.",
    mechanical: "Trace a rune that wounds memory-thieves.",
    regionId: "emberforge",
    bondId: "torin_flux",
    voice: "restless, sketches on ash",
    want: "Trace a rune that wounds memory-thieves.",
    gender: "man"
  },
  {
    kind: "npc",
    id: "ava_quench",
    name: "Ava Quench",
    sensory: "Quench steam pearls on her wrists at shift end.",
    mechanical: "Cool a blade without cracking its song.",
    regionId: "emberforge",
    bondId: "ava_quench",
    voice: "cool hands, hot temper",
    want: "Cool a blade without cracking its song.",
    gender: "woman"
  },
  {
    kind: "npc",
    id: "grim_coal",
    name: "Grim Coalhand",
    sensory: "Coal dust rings his mug like a second rim.",
    mechanical: "Keep Ember Pact collectors out of the floor.",
    regionId: "emberforge",
    bondId: "grim_coal",
    voice: "teasing, scarred knuckles",
    want: "Keep Ember Pact collectors out of the floor.",
    gender: "man"
  },
  {
    kind: "npc",
    id: "ness_art",
    name: "Ness Artificer",
    sensory: "Etching needle scars pattern the heel of their palm.",
    mechanical: "Build a latch the Crown cannot pick.",
    regionId: "emberforge",
    bondId: "ness_art",
    voice: "precise, humming tunes",
    want: "Build a latch the Crown cannot pick.",
    gender: "enby"
  },
  {
    kind: "npc",
    id: "rid_forge",
    name: "Rid Forge",
    sensory: "Forge spark pits line his leather apron like stars.",
    mechanical: "Teach a strike that will not shatter oaths.",
    regionId: "emberforge",
    bondId: "rid_forge",
    voice: "bellows voice, gentle with apprentices",
    want: "Teach a strike that will not shatter oaths.",
    gender: "man"
  },
  {
    kind: "npc",
    id: "fenn_path",
    name: "Fenn Path",
    sensory: "Sap tack pulls bark threads onto his sleeves.",
    mechanical: "Guide a party without selling their story.",
    regionId: "silkwood",
    bondId: "fenn_path",
    voice: "toothy grin, light feet",
    want: "Guide a party without selling their story.",
    gender: "man"
  },
  {
    kind: "npc",
    id: "wren_story",
    name: "Wren Story",
    sensory: "Moss stains her knees like green gloves.",
    mechanical: "Collect a tale owed to the forest floor.",
    regionId: "silkwood",
    bondId: "wren_story",
    voice: "sing-song, uncanny pause",
    want: "Collect a tale owed to the forest floor.",
    gender: "woman"
  },
  {
    kind: "npc",
    id: "lark_sap",
    name: "Lark Sap",
    sensory: "Sap glass shines on their fingertips like candy.",
    mechanical: "Tap a tree that still remembers travelers.",
    regionId: "silkwood",
    bondId: "lark_sap",
    voice: "cheerful, watches birds",
    want: "Tap a tree that still remembers travelers.",
    gender: "enby"
  },
  {
    kind: "npc",
    id: "cole_thorn",
    name: "Cole Thorn",
    sensory: "Thorn prick blood dots his boot lace holes.",
    mechanical: "Cut a path that does not bleed the roots.",
    regionId: "silkwood",
    bondId: "cole_thorn",
    voice: "quiet, knife at belt",
    want: "Cut a path that does not bleed the roots.",
    gender: "man"
  },
  {
    kind: "npc",
    id: "uma_grin",
    name: "Uma Grin",
    sensory: "Tooth marks score the leather of her story belt.",
    mechanical: "Trade a grin charm for a true name.",
    regionId: "silkwood",
    bondId: "uma_grin",
    voice: "bright, unsettling cheer",
    want: "Trade a grin charm for a true name.",
    gender: "woman"
  },
  {
    kind: "npc",
    id: "dax_scar",
    name: "Dax Scar",
    sensory: "Scar tissue pulls his grin tighter on dust days.",
    mechanical: "Win a contract that keeps kids off the line.",
    regionId: "ashbound_marches",
    bondId: "dax_scar",
    voice: "barking laugh, loyal",
    want: "Win a contract that keeps kids off the line.",
    gender: "man"
  },
  {
    kind: "npc",
    id: "venn_scout",
    name: "Venn Scout",
    sensory: "March dust films her teeth when she forgets a scarf.",
    mechanical: "Scout a pass without lighting the border.",
    regionId: "ashbound_marches",
    bondId: "venn_scout",
    voice: "pragmatic, map in head",
    want: "Scout a pass without lighting the border.",
    gender: "woman"
  },
  {
    kind: "npc",
    id: "ira_horn",
    name: "Ira Horn",
    sensory: "Horn resin sticks to their palms like honey.",
    mechanical: "Sound a horn that will not start a war.",
    regionId: "ashbound_marches",
    bondId: "ira_horn",
    voice: "sharp, resin on hands",
    want: "Sound a horn that will not start a war.",
    gender: "enby"
  },
  {
    kind: "npc",
    id: "garr_company",
    name: "Garr Company",
    sensory: "Company chalk dusts his cuffs after roll call.",
    mechanical: "Keep the company roster from losing names.",
    regionId: "ashbound_marches",
    bondId: "garr_company",
    voice: "tired, counts heads",
    want: "Keep the company roster from losing names.",
    gender: "man"
  },
  {
    kind: "npc",
    id: "mae_border",
    name: "Mae Border",
    sensory: "Border oil darkens the braid at the nape of her neck.",
    mechanical: "Hold a line that is not for sale.",
    regionId: "ashbound_marches",
    bondId: "mae_border",
    voice: "still, rifle easy",
    want: "Hold a line that is not for sale.",
    gender: "woman"
  }
] as LibraryNpc[]

export const CAST_SENSORY: Record<string, string> = {
  kael_rivervale: "Cider steam and river mist mix on his cuffs at the toll bowl.",
  sera_llerivalen: "Gallery perfume follows her like a polite lie that never fades.",
  theron_frosthold: "Ash rimed snow clings to his exile cloak like an unpaid debt.",
  lyra_silvergale: "Moonlit salt dusts her archivist gloves after vault readings.",
  daren_ember: "Forge heat lives in his palms long after the coals bank down.",
  isyra_veil: "Black thread knots their fingers where a Circle seal should sit.",
  marrow_silkwood: "Sap-sweet breath fogs their grin when the path demands a price.",
  commander_ash: "March horn resin stains her knuckles before the first salute.",
  prior_aldrin: "Herb steam and tired candle wax scent his travel cloak.",
  gran_innkeep: "Hearth smoke and tapped cider cling to her apron strings nightly.",
  ysra_venn: "Salt spray and ferry rope tar cling to her weathered cuffs.",
  orren_vale: "Brass polish and cold dome air follow his measured steps.",
  miri_lark: "Hearth heat and honey steam wrap her apron at the Lantern & Lark.",
  cael_maren: "Court perfume and manor rain scent his tailored sleeves.",
}

const CAST_REGION_ID: Record<string, string> = {
  Rivervale: "rivervale",
  Llerivalen: "llerivalen",
  Silvergale: "silvergale",
  Frosthold: "frosthold",
  Emberforge: "emberforge",
  Silkwood: "silkwood",
  "The Ashbound Marches": "ashbound_marches",
  "Harbor Estuary": "harbor_estuary",
}

export function libraryNpcFromCast(cast: CastNpcDefinition): LibraryNpc {
  // Cast members without an authored sensory line fall back to their voice so
  // library retrieval never throws for a registered NPC.
  const sensory = CAST_SENSORY[cast.id] ?? cast.voice
  const regionId = CAST_REGION_ID[cast.region] ?? "rivervale"
  return {
    kind: "npc",
    id: cast.id,
    name: cast.name,
    sensory,
    mechanical: cast.want.slice(0, 80),
    regionId,
    bondId: cast.id,
    voice: cast.voice,
    want: cast.want,
    gender: cast.gender,
  }
}

/** Ensure cast sensory covers every ELDORIA_NPC_CAST id. */
export const CAST_NPC_LIBRARY: LibraryNpc[] = ELDORIA_NPC_CAST.map(libraryNpcFromCast)

export function lookupNpc(id: string): LibraryNpc | undefined {
  const row = NPCS.find((n) => n.id === id)
  if (row) return row
  const cast = castNpcDefinitions().find((c) => c.id === id)
  return cast ? libraryNpcFromCast(cast) : undefined
}
