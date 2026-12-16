import { CANONICAL_CHARACTERS } from "@/lib/art/canonical-characters"
import {
  characterShotPrompt,
  enemyPrompt,
  locationInteriorPrompt,
  momentPrompt,
  pgArt,
  regionMoodFromBible,
  regionPrompt,
  worldLocationDesc,
} from "@/lib/art/prompts"
import { ELDORIA_REGIONS } from "@/lib/world/eldoria-bible"
import { WORLD_LOCATIONS } from "@/lib/types"

export const MAX_ART_ASSETS = 330

const ARCHETYPES = ["enchantress", "scholar", "shadow", "knight", "wanderer", "devoted"] as const

const ENEMIES: { id: string; visual: string }[] = [
  { id: "goblin_raider", visual: "wiry green raider, crude iron, torch" },
  { id: "skeleton_lancer", visual: "skeletal knight, tarnished lance, tattered banner" },
  { id: "shadow_wolf", visual: "smoke-furred wolf, glowing violet eyes" },
  { id: "cultist_acolyte", visual: "hooded cultist, bone mask, black candles" },
  { id: "ember_elemental", visual: "humanoid magma and obsidian, heat shimmer" },
  { id: "memory_wisp", visual: "floating parchment spirit, ink tendrils" },
  { id: "river_bandit", visual: "masked bandit, river cloak, grappling hook" },
  { id: "frost_troll", visual: "ice-crusted troll, frozen breath" },
  { id: "spider_silkwood", visual: "jewel abdomen forest spider, dew webs" },
  { id: "corrupted_guard", visual: "town guard with hollow eyes, cracked armour" },
  { id: "ashbound_merc", visual: "mercenary in burnt leathers, crossbow" },
  { id: "fae_changeling", visual: "beautiful fae with wrong shadow, moth wings" },
  { id: "death_knight_echo", visual: "phantom knight, translucent plate" },
  { id: "void_crawler", visual: "many-legged shadow beast, cave" },
  { id: "harpy_scout", visual: "winged harpy scout, cliff sky" },
  { id: "slime_royal", visual: "crown-shaped slime, dungeon torchlight" },
  { id: "dragonkin_sentry", visual: "dragonkin guard, scale mail, spear" },
  { id: "hollow_scribe", visual: "floating ink-monk automaton, quill arms" },
]

const STORY_MOMENTS: { id: string; desc: string }[] = [
  { id: "opening_inn", desc: "Tarnished Flagon inn at dusk, lantern glow, cloaked stranger at the bar" },
  { id: "hollow_crown_reveal", desc: "black memory crown drinking names from golden air" },
  { id: "masked_ball", desc: "Llerivalen palace ball, masks and chandeliers, tension" },
  { id: "river_bridge", desc: "lovers silhouetted on Rivervale bridge, mist and roses" },
  { id: "forge_sparks", desc: "Emberforge forge kiss of steel, sparks like embers" },
  { id: "silver_archives", desc: "moonlit memory vault, floating glyph pages" },
  { id: "frost_oath", desc: "Frosthold wall oath in snow, wolf banners" },
  { id: "silkwood_path", desc: "enchanted forest path shifting, bioluminescent petals" },
  { id: "ashbound_camp", desc: "mercenary campfires on grey marches, war drums distant" },
  { id: "first_kiss_pg", desc: "almost-kiss in candlelight, hands almost touching, PG-13" },
  { id: "battle_rally", desc: "heroes back-to-back before charge, storm sky" },
  { id: "victory_dawn", desc: "dawn over Eldoria after battle, hope and scars" },
  { id: "companion_oath", desc: "companions clasp wrists in firelight, found family" },
  { id: "quest_scroll", desc: "illuminated quest scroll unrolling, wax seal" },
  { id: "keepsake_frame", desc: "ornate keepsake locket with scene inside, gold filigree" },
  { id: "dragon_awakening", desc: "Dragonspire trembles, amethyst eyes open" },
  { id: "court_intrigue", desc: "whispered secrets behind fan at court" },
  { id: "market_chaos", desc: "Rivervale market scramble, colourful stalls" },
  { id: "necropolis_gate", desc: "Deadhoven gate of bones, green witch-light" },
  { id: "sunfire_throne", desc: "Sunfire Citadel throne room, molten sun windows" },
  { id: "memory_loss", desc: "names fading from mural as ink runs" },
  { id: "rescue_carry", desc: "hero carrying wounded ally through rain, devotion" },
  { id: "tent_confession", desc: "two adults talking honestly in campaign tent, night" },
  { id: "wolf_companion", desc: "war wolf beside hero on ridge, loyalty" },
  { id: "veiled_meeting", desc: "secret Circle meeting, constellation map table" },
  { id: "dungeon_descent", desc: "torch descent into Darkhoile caverns" },
  { id: "legendary_blade", desc: "legendary sword in stone pedestal, holy light" },
  { id: "romance_dance", desc: "slow dance at feast, eyes locked, PG-13" },
  { id: "betrayal_reveal", desc: "mask removed revealing traitor, shock" },
  { id: "march_horizon", desc: "Ashbound army on horizon, refugees fleeing" },
  { id: "starfall_ritual", desc: "Silvergale ritual under falling stars" },
  { id: "inn_hearth", desc: "gran's hearth, warm bread, safe for a moment" },
  { id: "crown_shattered", desc: "Hollow Crown cracking, memories released as light" },
  { id: "sail_departure", desc: "river boat leaving at sunrise, new chapter" },
  { id: "library_secret", desc: "hidden door behind bookshelf, dust motes" },
  { id: "storm_siege", desc: "castle walls in lightning, defiance" },
  { id: "festival_lights", desc: "river festival paper lanterns on water" },
  { id: "wounded_ally", desc: "healer hands glowing over injured knight" },
  { id: "map_unfurled", desc: "hand-painted map of Eldoria on table" },
  { id: "boss_door", desc: "massive boss chamber doors opening, light within" },
  { id: "love_letter", desc: "sealed letter with wax heart, candle" },
  { id: "winter_march", desc: "snow march, breath fog, determination" },
  { id: "garden_midnight", desc: "palace moon garden, jasmine, danger" },
  { id: "oath_breaker", desc: "broken sword on altar, consequences" },
  { id: "eclipse_omen", desc: "eclipse over capital, crows" },
  { id: "found_treasure", desc: "chest open, gold and relic glow" },
  { id: "tavern_song", desc: "bard on table, laughing crowd" },
  { id: "shadow_duel", desc: "two blades crossing in alley rain" },
  { id: "tower_escape", desc: "rope escape from tower window, moon" },
  { id: "reunion_embrace", desc: "friends reuniting after battle, relief" },
]

const LEGENDARY_ITEMS = [
  "moonthread_mantle",
  "emberheart_blade",
  "hollow_sigh_ring",
  "silvergale_locket",
  "ashbound_compass",
  "rivervale_rose_brooch",
  "crown_fragment",
  "frostwolf_pelt",
  "dragonscale_gauntlet",
  "memory_vial",
  "sunfire_crown_shard",
  "silkwood_speaking_harp",
  "veiled_mask",
  "oathbreaker_chains",
  "starfall_quill",
  "gran_hearth_key",
  "pyraeon_embrace",
  "lich_phylactery_fake",
  "changeling_mirror",
  "dawnward_banner",
  "lover_knot_bracelet",
  "forgemaster_hammer",
  "circle_codex",
  "march_warhorn",
  "bloom_petal_dagger",
] as const

export function buildArtManifest(): Record<string, string> {
  const m: Record<string, string> = {}

  m["landing.hero"] = pgArt(
    "panoramic elven spires and river lanterns at dusk, heroine silhouette on bridge, roses and mist, gold leaf",
  )

  for (const id of ARCHETYPES) {
    m[`archetype.${id}`] = pgArt(`character archetype card art for ${id}, waist-up, ornamental frame`)
  }

  for (const c of CANONICAL_CHARACTERS) {
    const shots = c.tier === "major" ? (["portrait", "mood", "scene"] as const) : (["portrait"] as const)
    for (const shot of shots) {
      m[`char.${c.id}.${shot}`] = characterShotPrompt(c.id, shot)
    }
  }

  for (const r of ELDORIA_REGIONS) {
    m[`region.${r.id}`] = regionPrompt(r.name, r.mood)
  }

  for (const loc of WORLD_LOCATIONS) {
    m[`location.${loc.id}`] = locationInteriorPrompt(loc.name, loc.description)
  }

  for (const e of ENEMIES) {
    m[`enemy.${e.id}`] = enemyPrompt(e.id.replace(/_/g, " "), e.visual)
  }

  for (const moment of STORY_MOMENTS) {
    m[`moment.${moment.id}`] = momentPrompt(moment.desc)
  }

  const pages: Record<string, string> = {
    home: "campaign lobby, leather journal, map and roses",
    pricing: "treasure vault with gentle gold light, not garish",
    auth: "castle gate at twilight, welcoming candle",
    signup: "new chapter quill and blank parchment, sunrise",
    profile: "hero keepsakes on velvet tray",
    create: "character silhouettes before stained glass",
    campaigns: "shelf of adventure tomes with glowing spines",
    game: "open story book with floating motes",
    login: "keyhole light in ancient door",
    loading: "quill writing invisible ink, soft glow",
  }
  for (const [id, desc] of Object.entries(pages)) {
    m[`page.hero.${id}`] = pgArt(`page hero banner: ${desc}, wide cinematic crop`)
  }

  const sections = [
    "pricing_tiers",
    "auth_form",
    "profile_stats",
    "inventory_grid",
    "quest_log",
    "companion_roster",
    "world_map",
    "combat_banner",
    "settings_panel",
    "tutorial",
    "checkout",
    "footer",
    "empty_state",
    "error_state",
    "celebration",
  ]
  for (const id of sections) {
    m[`section.${id}`] = pgArt(`subtle parchment texture panel background for ${id.replace(/_/g, " ")}, vignette`)
  }

  const states = [
    "loading_quill",
    "empty_inventory",
    "empty_quests",
    "empty_keepsakes",
    "error_friendly",
    "victory_soft",
    "defeat_hope",
    "waiting_dm",
    "offline",
    "search",
    "paused",
    "no_turns",
  ]
  for (const id of states) {
    m[`state.${id}`] = pgArt(`empty state illustration ${id.replace(/_/g, " ")}, gentle, single focal object`)
  }

  for (const tier of ["common", "uncommon", "rare", "epic", "legendary"] as const) {
    m[`rarity.${tier}`] = pgArt(`item rarity emblem icon for ${tier} tier, single faceted jewel in worn metal, clear silhouette at small sizes, centered on dark velvet`)
  }

  for (const item of LEGENDARY_ITEMS) {
    m[`item.legendary.${item}`] = pgArt(`legendary magic item still life: ${item.replace(/_/g, " ")}, single centered object in full view, grazing light reveals its material and signs of use, soft contact shadow, plain dark ground, legible at icon size`)
  }

  for (const id of ["quest", "keepsake", "inventory", "companion", "boss_intro", "affection"]) {
    m[`frame.${id}`] = pgArt(`ornamental UI frame border motif for ${id}, gold filigree on dark velvet`)
  }

  const factions = [
    ["crown", "royal lion sigil on ermine"],
    ["silver_concord", "silver tree and moon"],
    ["ember_pact", "hammer and flame anvil"],
    ["ashbound_companies", "burned reed banner"],
    ["veiled_circle", "constellation veil"],
  ] as const
  for (const [id, desc] of factions) {
    m[`faction.${id}`] = pgArt(`faction heraldry banner: ${desc}`)
  }

  const extras: [string, string][] = [
    ["dungeon.mood.deadhoven", regionMoodFromBible("deadhoven")],
    ["dungeon.mood.darkhoile", "deep cave blue-black"],
    ["dungeon.mood.shadowcren", "cursed mirror fortress"],
    ["dungeon.mood.dragonspire", "tower storm clouds"],
    ["romance.spark.hand", "two hands nearly touching, candle"],
    ["romance.spark.glance", "across crowded room glance"],
    ["romance.spark.dance", "feast dance blur"],
    ["romance.spark.letter", "wax seal heart"],
    ["romance.spark.gift", "rose on pillow"],
    ["romance.spark.storm", "shelter together in rain"],
    ["romance.spark.fire", "fireplace confessions"],
    ["romance.spark.road", "shared horse on road"],
    ["romance.spark.wound", "tending bandages tender"],
    ["romance.spark.star", "rooftop stargazing"],
    ["romance.spark.market", "stealing apples together"],
    ["ambient.embers", "floating ember particles texture on black"],
    ["ambient.petals", "rose petals falling soft focus"],
    ["ambient.motes", "dust motes in sunbeam"],
    ["ambient.mist", "river mist at night bokeh"],
  ]
  for (const [key, desc] of extras) {
    m[key] = pgArt(desc)
  }

  // Pad with additional location mood variants until we approach cap without exceeding
  let i = 0
  for (const loc of WORLD_LOCATIONS) {
    const nk = `location.${loc.id}.dusk`
    if (!m[nk]) {
      m[nk] = locationInteriorPrompt(loc.name, `${loc.description}, dusk atmosphere`)
      i++
    }
    if (Object.keys(m).length >= MAX_ART_ASSETS) break
  }

  const count = Object.keys(m).length
  if (count > MAX_ART_ASSETS) {
    throw new Error(`Art manifest ${count} exceeds cap ${MAX_ART_ASSETS}`)
  }
  return m
}

export const ART_MANIFEST: Record<string, string> = buildArtManifest()
export const ART_MANIFEST_KEYS: string[] = Object.keys(ART_MANIFEST).sort()

export function artPromptForKey(key: string): string | null {
  return ART_MANIFEST[key] ?? null
}

export function isValidArtKey(key: string): boolean {
  return /^[a-z0-9][a-z0-9._-]{0,96}$/.test(key) && key in ART_MANIFEST
}