import type {
  CharacterClass,
  CharacterRace,
  CharacterBackground,
  CharacterAlignment,
} from "@/lib/types"
import type { CharacterGender } from "@/lib/game/character-meta"

export interface QuickStartPreset {
  label: string
  character_class: CharacterClass
  character_race: CharacterRace
  background: CharacterBackground
  alignment: CharacterAlignment
  spells: string[]
  strength: number
  dexterity: number
  constitution: number
  intelligence: number
  wisdom: number
  charisma: number
  flavour: string
  gender: CharacterGender
  pronouns: "she/her" | "he/him" | "they/them"
}

export const QUICK_START_PRESETS: QuickStartPreset[] = [
  {
    label: "Lady Vesper",
    character_class: "Sorcerer",
    character_race: "Half-Elf",
    background: "Noble",
    alignment: "Chaotic Good",
    spells: ["Fire Bolt", "Prestidigitation", "Charm Person", "Shield"],
    strength: 8,
    dexterity: 12,
    constitution: 13,
    intelligence: 10,
    wisdom: 11,
    charisma: 15,
    flavour: "A court sorceress with a dangerous smile and magic that answers when her heart races.",
    gender: "woman",
    pronouns: "she/her",
  },
  {
    label: "Elariel",
    character_class: "Wizard",
    character_race: "Elf",
    background: "Sage",
    alignment: "Chaotic Good",
    spells: ["Fire Bolt", "Mage Hand", "Magic Missile", "Shield"],
    strength: 8,
    dexterity: 14,
    constitution: 12,
    intelligence: 15,
    wisdom: 13,
    charisma: 10,
    flavour: "An elven archivist who reads fate in starlight—and in the eyes of strangers.",
    gender: "woman",
    pronouns: "she/her",
  },
  {
    label: "Mira Swiftfoot",
    character_class: "Rogue",
    character_race: "Halfling",
    background: "Criminal",
    alignment: "Chaotic Neutral",
    spells: [],
    strength: 8,
    dexterity: 15,
    constitution: 13,
    intelligence: 12,
    wisdom: 10,
    charisma: 14,
    flavour: "A quick-witted rogue who trusts her instincts, her charm, and very little else.",
    gender: "woman",
    pronouns: "she/her",
  },
  {
    label: "Ser Roland",
    character_class: "Fighter",
    character_race: "Human",
    background: "Soldier",
    alignment: "Lawful Good",
    spells: [],
    strength: 15,
    dexterity: 13,
    constitution: 14,
    intelligence: 8,
    wisdom: 12,
    charisma: 10,
    flavour: "A steadfast knight who keeps his vows—and notices who needs protecting.",
    gender: "man",
    pronouns: "he/him",
  },
  {
    label: "Brother Aldric",
    character_class: "Cleric",
    character_race: "Dwarf",
    background: "Acolyte",
    alignment: "Lawful Good",
    spells: ["Sacred Flame", "Guidance", "Cure Wounds", "Bless"],
    strength: 13,
    dexterity: 8,
    constitution: 14,
    intelligence: 10,
    wisdom: 15,
    charisma: 12,
    flavour: "A dwarven priest whose divine favour mends wounds and smites the wicked.",
    gender: "man",
    pronouns: "he/him",
  },
  {
    label: "Sylvara",
    character_class: "Ranger",
    character_race: "Half-Elf",
    background: "Outlander",
    alignment: "Neutral Good",
    spells: ["Hunter's Mark", "Cure Wounds"],
    strength: 12,
    dexterity: 15,
    constitution: 13,
    intelligence: 10,
    wisdom: 14,
    charisma: 8,
    flavour: "A half-elven hunter who reads the land and never misses her quarry.",
    gender: "woman",
    pronouns: "she/her",
  },
]

export interface StoryArchetype {
  id: string
  emoji: string
  title: string
  tagline: string
  preset: QuickStartPreset
}

export const STORY_ARCHETYPES: StoryArchetype[] = [
  { id: "enchantress", emoji: "✨", title: "The Enchantress", tagline: "Magic and charm", preset: QUICK_START_PRESETS[0]! },
  { id: "scholar", emoji: "📖", title: "The Scholar", tagline: "Secrets and starlight", preset: QUICK_START_PRESETS[1]! },
  { id: "shadow", emoji: "🌙", title: "The Shadow", tagline: "Wit and nerve", preset: QUICK_START_PRESETS[2]! },
  { id: "knight", emoji: "🛡️", title: "The Knight", tagline: "Honor and devotion", preset: QUICK_START_PRESETS[3]! },
  { id: "wanderer", emoji: "🌿", title: "The Wanderer", tagline: "Wild hearts, open roads", preset: QUICK_START_PRESETS[5]! },
  { id: "devoted", emoji: "💫", title: "The Devoted", tagline: "Faith and healing", preset: QUICK_START_PRESETS[4]! },
]