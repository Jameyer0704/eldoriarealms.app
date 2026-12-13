export interface GameSession {
  id: string
  owner_user_id: string | null
  name: string
  status: "waiting" | "playing" | "paused" | "finished"
  max_players: number
  invite_token: string | null
  invite_only: boolean
  content_mode: string | null
  current_story_step: string | null
  current_turn_player_id: string | null
  story_summary: string | null
  summary_events_count: number
  story_memory: Record<string, unknown> | null
  created_at: Date
  started_at: Date | null
  updated_at: Date
}

export interface Player {
  id: string
  session_id: string
  user_id: string | null
  player_token: string | null
  player_name: string | null
  character_name: string | null
  character_class: string | null
  character_race: string | null
  background: string | null
  alignment: string | null
  level: number
  experience_points: number
  hit_points: number
  max_hit_points: number
  armor_class: number
  strength: number
  dexterity: number
  constitution: number
  intelligence: number
  wisdom: number
  charisma: number
  gold: number
  location: string | null
  spells: unknown
  is_ready: boolean
  created_at: Date
  updated_at: Date
  // --- overhaul v2 (migration 009) ---
  proficient_skills: string[]
  proficient_saves: string[]
  spell_slots: Record<string, number>
  spell_slots_max: Record<string, number>
  conditions: string[]
  death_save_successes: number
  death_save_failures: number
  is_dying: boolean
  asi_points: number
}

export interface InventoryItem {
  id: string
  player_id: string
  item_name: string
  item_type: string
  description: string
  quantity: number
  damage: string | null
  armor_bonus: number
  is_equipped: boolean
  // --- overhaul v2 (migration 009) ---
  value_gp: number
  weight_lb: number
  slot: string | null
  rarity: string | null
  damage_type: string | null
  properties: Record<string, unknown> | null
  created_at: string
}

export interface GameEvent {
  id: string
  session_id: string
  event_type: "narration" | "combat" | "player_action" | "system" | "dice_roll" | "loot" | "level_up"
  message: string
  player_id: string | null
  engine_output_id?: string | null
  created_at: string
  dice_data?: DiceRoll | null
}

export interface DiceRoll {
  dice: string // e.g., "d20", "2d6"
  results: number[]
  modifier?: number
  total: number
  purpose?: string // Added purpose for context (e.g., "Initiative", "Stealth Check", "Attack Roll")
  success?: boolean // Whether the roll was successful
  dc?: number // Difficulty class if applicable
  advantage?: boolean
  disadvantage?: boolean
  dropped?: number[]
}

export interface StoryProgress {
  id: string
  session_id: string
  chapter: number
  location: string
  quests_completed: string[]
  monsters_defeated: string[]
  boss_defeated: boolean
  story_context: string | null
  created_at: string
  updated_at: string
}

export interface Enemy {
  name: string
  current_hp: number
  max_hp: number
  armor_class: number
}

export interface LevelUpReward {
  level: number
  hp_gain: number
  new_abilities: string[]
  new_spells: string[]
  stat_increases: Record<string, number>
  features: string[]
}

export const CHARACTER_CLASSES = [
  "Fighter",
  "Wizard",
  "Rogue",
  "Cleric",
  "Ranger",
  "Paladin",
  "Barbarian",
  "Bard",
  "Druid",
  "Monk",
  "Sorcerer",
  "Warlock",
] as const

export const CHARACTER_RACES = [
  "Human",
  "Elf",
  "Dwarf",
  "Halfling",
  "Dragonborn",
  "Tiefling",
  "Half-Elf",
  "Half-Orc",
  "Gnome",
  "Goliath",
  "Aasimar",
  "Tabaxi",
] as const

export const CHARACTER_BACKGROUNDS = [
  "Acolyte",
  "Charlatan",
  "Criminal",
  "Entertainer",
  "Folk Hero",
  "Guild Artisan",
  "Hermit",
  "Noble",
  "Outlander",
  "Sage",
  "Sailor",
  "Soldier",
  "Urchin",
] as const

export const CHARACTER_ALIGNMENTS = [
  "Lawful Good",
  "Neutral Good",
  "Chaotic Good",
  "Lawful Neutral",
  "True Neutral",
  "Chaotic Neutral",
  "Lawful Evil",
  "Neutral Evil",
  "Chaotic Evil",
] as const

export const SPELLCASTER_SPELLS: Record<string, { cantrips: string[]; level1: string[] }> = {
  Wizard: {
    cantrips: [
      "Fire Bolt",
      "Ray of Frost",
      "Mage Hand",
      "Prestidigitation",
      "Light",
      "Minor Illusion",
      "Shocking Grasp",
      "Chill Touch",
    ],
    level1: [
      "Magic Missile",
      "Shield",
      "Burning Hands",
      "Sleep",
      "Detect Magic",
      "Mage Armor",
      "Thunderwave",
      "Charm Person",
      "Identify",
      "Feather Fall",
    ],
  },
  Sorcerer: {
    cantrips: [
      "Fire Bolt",
      "Ray of Frost",
      "Mage Hand",
      "Prestidigitation",
      "Light",
      "Shocking Grasp",
      "Acid Splash",
      "Dancing Lights",
    ],
    level1: [
      "Magic Missile",
      "Shield",
      "Burning Hands",
      "Sleep",
      "Charm Person",
      "Chromatic Orb",
      "Thunderwave",
      "Fog Cloud",
    ],
  },
  Warlock: {
    cantrips: ["Eldritch Blast", "Chill Touch", "Mage Hand", "Minor Illusion", "Prestidigitation", "True Strike"],
    level1: [
      "Hex",
      "Armor of Agathys",
      "Hellish Rebuke",
      "Charm Person",
      "Witch Bolt",
      "Protection from Evil and Good",
    ],
  },
  Cleric: {
    cantrips: ["Sacred Flame", "Guidance", "Light", "Spare the Dying", "Thaumaturgy", "Toll the Dead"],
    level1: [
      "Cure Wounds",
      "Healing Word",
      "Bless",
      "Shield of Faith",
      "Guiding Bolt",
      "Inflict Wounds",
      "Sanctuary",
      "Command",
    ],
  },
  Druid: {
    cantrips: ["Druidcraft", "Produce Flame", "Shillelagh", "Thorn Whip", "Guidance", "Poison Spray"],
    level1: [
      "Cure Wounds",
      "Healing Word",
      "Entangle",
      "Faerie Fire",
      "Thunderwave",
      "Goodberry",
      "Fog Cloud",
      "Speak with Animals",
    ],
  },
  Bard: {
    cantrips: ["Vicious Mockery", "Minor Illusion", "Light", "Mage Hand", "Prestidigitation", "Dancing Lights"],
    level1: [
      "Healing Word",
      "Cure Wounds",
      "Charm Person",
      "Sleep",
      "Thunderwave",
      "Dissonant Whispers",
      "Faerie Fire",
      "Heroism",
    ],
  },
  Paladin: {
    cantrips: [],
    level1: [
      "Cure Wounds",
      "Bless",
      "Shield of Faith",
      "Divine Favor",
      "Command",
      "Thunderous Smite",
      "Searing Smite",
      "Wrathful Smite",
    ],
  },
  Ranger: {
    cantrips: [],
    level1: [
      "Cure Wounds",
      "Hunter's Mark",
      "Ensnaring Strike",
      "Hail of Thorns",
      "Fog Cloud",
      "Speak with Animals",
      "Goodberry",
      "Longstrider",
    ],
  },
}

export const WORLD_LOCATIONS = [
  { id: "rivervale", name: "Rivervale", type: "town", description: "A peaceful trading hub along the river" },
  { id: "frosthold", name: "Frosthold", type: "town", description: "A fortress city in the frozen north" },
  {
    id: "dragonspire",
    name: "Dragonspire",
    type: "dungeon",
    description: "An ancient tower rumored to house a dragon",
  },
  { id: "emberforge", name: "Emberforge", type: "town", description: "A volcanic city of master smiths" },
  { id: "silvergale", name: "Silvergale", type: "town", description: "An elven city hidden in the forest" },
  { id: "treegnome", name: "Treegnome", type: "town", description: "A gnomish village in the great tree" },
  { id: "silkwood", name: "Silkwood", type: "forest", description: "A mysterious enchanted forest" },
  { id: "llerivalen", name: "Llerivalen", type: "town", description: "The capital city of the realm" },
  { id: "deadhoven", name: "Deadhoven", type: "dungeon", description: "A haunted necropolis" },
  { id: "darkhoile", name: "Darkhoile", type: "dungeon", description: "A deep cave system filled with monsters" },
  { id: "shadowcren", name: "Shadow Cren", type: "dungeon", description: "A cursed fortress" },
  { id: "darenshold", name: "Darenshold", type: "dungeon", description: "The lair of the demon lord" },
  { id: "ravenshadow", name: "Ravenshadow", type: "dungeon", description: "A mountain fortress of dark cultists" },
  { id: "sambelln", name: "Sambelln", type: "town", description: "A desert oasis trading post" },
  { id: "sunfire_citadel", name: "Sunfire Citadel", type: "boss", description: "Home of the Fire Lord" },
  { id: "crestcaven", name: "Crestcaven Shale Caer", type: "dungeon", description: "Underground dwarven ruins" },
]

export type CharacterClass = (typeof CHARACTER_CLASSES)[number]
export type CharacterRace = (typeof CHARACTER_RACES)[number]
export type CharacterBackground = (typeof CHARACTER_BACKGROUNDS)[number]
export type CharacterAlignment = (typeof CHARACTER_ALIGNMENTS)[number]

export interface GameSettings {
  nsfw_mode: boolean
  age_verified: boolean
}
