/** Locked cartoon style clause for generated art (v2). */
export const CARTOON_STYLE_LOCK =
  "premium cartoon fantasy illustration, modern animated feature style, clean confident dark-plum outlines, smooth cel shading, stylized appealing shapes, expressive large eyes, midnight-navy and teal with warm lantern gold and wine-rose accents, polished high-budget romance game art, all characters clearly adult, PG-13, no text"

/**
 * Fixed visual bible for named Eldoria characters. The exact `visual` string is
 * reused in every art prompt so portraits, mood shots and scenes stay consistent.
 */
export interface CanonicalCharacter {
  id: string
  name: string
  role: string
  /** PG-13 shared library — no nudity, no sexual acts in art prompts */
  visual: string
  tier: "major" | "supporting"
  tags: ("npc" | "love_interest" | "companion" | "boss" | "villain" | "faction_leader")[]
}

export const CANONICAL_CHARACTERS: CanonicalCharacter[] = [
  {
    id: "kael_rivervale",
    name: "Kael Thornmantle",
    role: "Rivervale smuggler",
    tier: "major",
    tags: ["npc", "love_interest"],
    visual:
      "man 28, olive skin, black hair tied back, amber eyes, scar through left brow, worn leather coat over linen shirt, silver signet on a cord, guarded half-smile",
  },
  {
    id: "sera_llerivalen",
    name: "Seraphine DuMont",
    role: "Queen's handmaiden",
    tier: "major",
    tags: ["npc", "love_interest"],
    visual:
      "woman 26, porcelain skin, dark auburn chignon, grey-green eyes, dove-grey court gown with pearl collar, delicate silver mask pushed up on forehead, cool assessing gaze",
  },
  {
    id: "theron_frosthold",
    name: "Theron Ashvein",
    role: "Exile knight",
    tier: "major",
    tags: ["npc", "love_interest"],
    visual:
      "man 32, weathered fair skin, short ice-blond hair, ice-blue eyes, frost-scarred jaw, blue-grey surcoat over mail, wolf-cloak pin, stern protective posture",
  },
  {
    id: "lyra_silvergale",
    name: "Lyra Moonwhisper",
    role: "Silver Concord archivist",
    tier: "major",
    tags: ["npc", "love_interest"],
    visual:
      "woman 29, moon-pale skin, silver-white hair in long braid, violet eyes, leaf-green archivist robes, crystal memory shard at throat, fierce gentle expression",
  },
  {
    id: "daren_ember",
    name: "Daren Coalhand",
    role: "Emberforge smith",
    tier: "major",
    tags: ["npc", "love_interest"],
    visual:
      "man 30, bronze skin, shaved head with ember tattoos, warm brown eyes, soot-smudged forge apron over bare forearms, brass goggles on brow, teasing confident grin",
  },
  {
    id: "isyra_veil",
    name: "Isyra Vale",
    role: "Veiled Circle agent",
    tier: "major",
    tags: ["npc", "love_interest"],
    visual:
      "androgynous adult 27, deep brown skin, close-cropped coils, gold-flecked dark eyes, hooded midnight cloak, silver thread mask at collarbone, precise unreadable calm",
  },
  {
    id: "marrow_silkwood",
    name: "Marrow Wick",
    role: "Silkwood guide",
    tier: "supporting",
    tags: ["npc", "companion"],
    visual:
      "androgynous adult 24, moss-green skin tint, mushroom-white cropped hair, mismatched hazel eyes, patchwork forest cloak, bone charm necklace, too-wide cheerful smile",
  },
  {
    id: "commander_ash",
    name: "Commander Venn",
    role: "Mercenary captain",
    tier: "major",
    tags: ["npc", "villain"],
    visual:
      "woman 35, sun-weathered skin, braided black hair with grey streak, hawk eyes, ash-stained half-plate, mercenary company sash crimson and black, razor pragmatism",
  },
  {
    id: "prior_aldrin",
    name: "Prior Aldrin",
    role: "Traveling healer",
    tier: "supporting",
    tags: ["npc", "companion"],
    visual:
      "man 40, kind lined face, thinning chestnut hair, soft blue eyes, plain healer's robes with sun emblem, wooden staff, exhausted compassion",
  },
  {
    id: "gran_innkeep",
    name: "Gran Hesk",
    role: "Innkeeper",
    tier: "supporting",
    tags: ["npc"],
    visual:
      "woman 58, rosy weathered skin, iron-grey bun, sharp hazel eyes, flour-dusted apron over practical dress, inn keys at hip, no-nonsense warmth",
  },
  {
    id: "queen_maerwyn",
    name: "High Queen Maerwyn",
    role: "Ruler of Llerivalen",
    tier: "major",
    tags: ["faction_leader", "villain"],
    visual:
      "woman 38, regal mahogany skin, black hair in coronet braids, gold eyes, hollow black memory crown floating above brow, white-gold mantle, beautiful and terrifying",
  },
  {
    id: "archivist_thalen",
    name: "Archivist Thalen",
    role: "Silver Concord leader",
    tier: "major",
    tags: ["faction_leader"],
    visual:
      "elf man apparent 40, moon-silver hair, starlight grey eyes, mercury-blue ceremonial robes, memory vault keys on belt, patient scholar grief",
  },
  {
    id: "forgemaster_kaisa",
    name: "Forgemaster Kaisa",
    role: "Ember Pact leader",
    tier: "major",
    tags: ["faction_leader"],
    visual:
      "woman 45, volcanic tan skin, white-streaked black hair, ember-orange eyes, molten-scale forge mantle, hammer sigil gorget, volcanic authority",
  },
  {
    id: "general_march",
    name: "General Evara March",
    role: "Ashbound Companies warlord",
    tier: "major",
    tags: ["faction_leader", "villain"],
    visual:
      "woman 42, scarred tan skin, cropped iron-grey hair, one clouded eye, black plate with bone inlays, war banner of burnt reeds, ruthless charisma",
  },
  {
    id: "circle_matron",
    name: "Matron Sive",
    role: "Veiled Circle spymaster",
    tier: "major",
    tags: ["faction_leader"],
    visual:
      "woman 50, candle-pale skin, veil of black lace over silver hair, lavender eyes, midnight velvet with constellation embroidery, rings on every finger",
  },
  {
    id: "memory_thief",
    name: "The Nameless Curator",
    role: "Hollow Crown supplier",
    tier: "major",
    tags: ["villain", "boss"],
    visual:
      "hooded figure, face obscured by shifting ink-smoke, gloved hands holding glowing name-glyphs, robes like torn parchment, absence where identity should be",
  },
  {
    id: "hollow_warden",
    name: "Warden of the Hollow Crown",
    role: "Memory golem",
    tier: "major",
    tags: ["boss"],
    visual:
      "ten-foot armored construct of black glass and gold filigree, hollow faceplate leaking pale mist, crown-shaped core, cathedral-scale menace",
  },
  {
    id: "fire_lord",
    name: "Lord Pyraeon",
    role: "Sunfire Citadel tyrant",
    tier: "major",
    tags: ["boss", "villain"],
    visual:
      "man 36, bronze skin, hair like living flame, molten gold eyes, sunfire plate with ruby heartstone, cape of heat shimmer, cruel radiant pride",
  },
  {
    id: "silkwood_queen",
    name: "The Pale Bloom",
    role: "Silkwood fae predator",
    tier: "major",
    tags: ["boss", "villain"],
    visual:
      "ethereal woman apparent 30, bark-pale skin, flower crown of night orchids, black dew eyes, gown of living vines, beauty that feels hungry",
  },
  {
    id: "dragonspire_ancient",
    name: "Vaelith the Wakeful",
    role: "Dragon of Dragonspire",
    tier: "major",
    tags: ["boss"],
    visual:
      "ancient dragon, amethyst scales, candle-gold underbelly, scarred wings, one horn snapped, eyes like twin eclipses, coiled atop a ruined spire",
  },
  {
    id: "deadhoven_lich",
    name: "Arch-Lector Morvain",
    role: "Deadhoven necropolis lord",
    tier: "major",
    tags: ["boss", "villain"],
    visual:
      "lich in rotted bishop's regalia, candlewax skin, hole where heart was, iron crozier leaking soul-light, crown of grave nails",
  },
  {
    id: "shadowcren_knight",
    name: "Sir Caden Blackmarch",
    role: "Cursed fortress champion",
    tier: "major",
    tags: ["boss", "villain"],
    visual:
      "knight in black mirror armour reflecting wrong sky, helm visor closed, rose motif cracked on pauldron, ghost-white plume, tragic stillness",
  },
  {
    id: "darenshold_demon",
    name: "Belthurax",
    role: "Demon lord of Darenshold",
    tier: "major",
    tags: ["boss", "villain"],
    visual:
      "towering demon lord, obsidian horns, smouldering charcoal skin, eyes like furnace slits, broken angel chains at wrists, throne of bone",
  },
  {
    id: "companion_wolf",
    name: "Ashka",
    role: "Frosthold war wolf",
    tier: "supporting",
    tags: ["companion"],
    visual:
      "giant grey wolf, ice-blue eyes, frost-dusted fur, scar across muzzle, loyal intelligent gaze, silver collar charm",
  },
  {
    id: "companion_sprite",
    name: "Pipkin Brightneedle",
    role: "Gnome artificer aide",
    tier: "supporting",
    tags: ["companion"],
    visual:
      "gnome adult 30 height, copper hair spikes, brass goggles, soot freckles, tool bandolier, excited grin, clockwork firefly familiar",
  },
  {
    id: "companion_squire",
    name: "Rowan Valehart",
    role: "Earnest squire",
    tier: "supporting",
    tags: ["companion", "love_interest"],
    visual:
      "young adult 22, freckled skin, red-brown messy hair, earnest green eyes, polished but dented half-plate, practice sword, hopeful blush",
  },
  {
    id: "companion_witch",
    name: "Mirelle Ashcourt",
    role: "River witch ally",
    tier: "supporting",
    tags: ["companion", "love_interest"],
    visual:
      "woman 28, river-brown skin, wet-black curls, storm-grey eyes, herb-stained shawl, river stone amulets, sharp kind witch smile",
  },
  // Supporting court & town cast (portrait-only)
  {
    id: "captain_riverwatch",
    name: "Captain Helisse",
    role: "Rivervale guard captain",
    tier: "supporting",
    tags: ["npc"],
    visual: "woman 34, river-town armour, auburn ponytail, watchful brown eyes, river serpent badge",
  },
  {
    id: "bard_tarnished",
    name: "Finn Alleyglass",
    role: "Tarnished Flagon bard",
    tier: "supporting",
    tags: ["npc"],
    visual: "man 31, lute, wine-stain velvet coat, laughing blue eyes, messy blond curls",
  },
  {
    id: "merchant_silk",
    name: "Lady Orise",
    role: "Silk merchant",
    tier: "supporting",
    tags: ["npc"],
    visual: "woman 36, jeweled headscarf, calculating smile, amber skin, silk sample bolts",
  },
  {
    id: "dwarf_envoy",
    name: "Brigg Stonevein",
    role: "Emberforge envoy",
    tier: "supporting",
    tags: ["npc"],
    visual: "dwarf man 120, braided beard rings, diplomatic emerald sash, gruff dignity",
  },
  {
    id: "elf_diplomat",
    name: "Caeris Liminal",
    role: "Silvergale envoy",
    tier: "supporting",
    tags: ["npc"],
    visual: "elf woman, moon tattoos on cheeks, silver diplomatic veil, calm grace",
  },
]

const charById = new Map(CANONICAL_CHARACTERS.map((c) => [c.id, c]))

export function canonicalCharacter(id: string): CanonicalCharacter | undefined {
  return charById.get(id)
}

/** Alias npc-cast ids to canonical visuals */
export function visualPromptForCharacter(id: string, shot: string): string {
  const c = canonicalCharacter(id)
  if (!c) return `${CARTOON_STYLE_LOCK}. fantasy ${id.replace(/_/g, " ")}, ${shot}, adult 21+`
  return `${CARTOON_STYLE_LOCK}. ${c.name}: ${c.visual}. Shot: ${shot}.`
}

/** Player hero on scene layers — paper-doll look summarized for prompts. */
export function playerCartoonVisual(summary: string): string {
  return `${CARTOON_STYLE_LOCK}. Player hero: ${summary.slice(0, 240)}`
}