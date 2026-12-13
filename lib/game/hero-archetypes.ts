import type { CharacterClass, CharacterRace } from "@/lib/types"
import type { CharacterGender, LoveInterestPreference } from "@/lib/game/character-meta"
import type { StoryBackgroundId, StoryHeart } from "@/lib/game/story-picks"
import type { CharacterAppearance } from "@/lib/game/appearance"
import {
  lineageToCharacterRace,
  presetAppearance,
  presetLegacyLook,
} from "@/lib/game/appearance"
import { recommendedSpellsForClass } from "@/lib/game/spell-picks"

export type HeroAppearancePresetId =
  | "enchantress"
  | "scholar"
  | "shadow"
  | "knight"
  | "wanderer"
  | "devoted"

export interface HeroAbilityScores {
  strength: number
  dexterity: number
  constitution: number
  intelligence: number
  wisdom: number
  charisma: number
}

export interface HeroArchetype {
  id: string
  title: string
  tagline: string
  suggestedName: string
  characterClass: CharacterClass
  storyBackground: StoryBackgroundId
  storyHeart: StoryHeart
  appearancePresetId: HeroAppearancePresetId
  stats: HeroAbilityScores
  spells: readonly string[]
  gender: CharacterGender
  pronouns: "she/her" | "he/him" | "they/them"
  loveInterest: LoveInterestPreference
}

export interface HeroAppearanceBundle {
  race: CharacterRace
  appearance: CharacterAppearance
  legacy: {
    hair: string
    eyes: string
    skinTone: string
    palette: string
    style: string
  }
}

function makeHero(row: Omit<HeroArchetype, "spells">): HeroArchetype {
  return {
    ...row,
    spells: recommendedSpellsForClass(row.characterClass),
  }
}

export const HERO_ARCHETYPES: readonly HeroArchetype[] = [
  makeHero({
    id: "lantern-knight",
    title: "The Lantern Knight",
    tagline: "A vow kept in torchlight",
    suggestedName: "Rowan Hale",
    characterClass: "Fighter",
    storyBackground: "noble",
    storyHeart: "kind",
    appearancePresetId: "knight",
    stats: {
      strength: 15,
      dexterity: 13,
      constitution: 14,
      intelligence: 8,
      wisdom: 12,
      charisma: 10,
    },
    gender: "woman",
    pronouns: "she/her",
    loveInterest: "anyone",
  }),
  makeHero({
    id: "star-archivist",
    title: "The Star Archivist",
    tagline: "Secrets filed by starlight",
    suggestedName: "Elowen Quill",
    characterClass: "Wizard",
    storyBackground: "scholar",
    storyHeart: "balanced",
    appearancePresetId: "scholar",
    stats: {
      strength: 8,
      dexterity: 14,
      constitution: 12,
      intelligence: 15,
      wisdom: 13,
      charisma: 10,
    },
    gender: "woman",
    pronouns: "she/her",
    loveInterest: "anyone",
  }),
  makeHero({
    id: "tide-sorceress",
    title: "The Tide Sorceress",
    tagline: "Magic that answers the tide",
    suggestedName: "Maris Vellum",
    characterClass: "Sorcerer",
    storyBackground: "noble",
    storyHeart: "balanced",
    appearancePresetId: "enchantress",
    stats: {
      strength: 8,
      dexterity: 13,
      constitution: 14,
      intelligence: 10,
      wisdom: 12,
      charisma: 15,
    },
    gender: "woman",
    pronouns: "she/her",
    loveInterest: "anyone",
  }),
  makeHero({
    id: "briar-ranger",
    title: "The Briar Ranger",
    tagline: "The wild road, read like a page",
    suggestedName: "Nim Thorn",
    characterClass: "Ranger",
    storyBackground: "wanderer",
    storyHeart: "kind",
    appearancePresetId: "wanderer",
    stats: {
      strength: 12,
      dexterity: 15,
      constitution: 13,
      intelligence: 10,
      wisdom: 14,
      charisma: 8,
    },
    gender: "woman",
    pronouns: "she/her",
    loveInterest: "anyone",
  }),
  makeHero({
    id: "hearth-cleric",
    title: "The Hearth Cleric",
    tagline: "A steady light for the wounded",
    suggestedName: "Sister Anwen",
    characterClass: "Cleric",
    storyBackground: "devoted",
    storyHeart: "kind",
    appearancePresetId: "devoted",
    stats: {
      strength: 13,
      dexterity: 8,
      constitution: 14,
      intelligence: 10,
      wisdom: 15,
      charisma: 12,
    },
    gender: "woman",
    pronouns: "she/her",
    loveInterest: "anyone",
  }),
  makeHero({
    id: "quiet-knife",
    title: "The Quiet Knife",
    tagline: "Wit first, noise never",
    suggestedName: "Sable Fen",
    characterClass: "Rogue",
    storyBackground: "shadow",
    storyHeart: "balanced",
    appearancePresetId: "shadow",
    stats: {
      strength: 8,
      dexterity: 15,
      constitution: 14,
      intelligence: 12,
      wisdom: 10,
      charisma: 13,
    },
    gender: "woman",
    pronouns: "she/her",
    loveInterest: "anyone",
  }),
]

export function heroArchetypeById(id: string | null | undefined): HeroArchetype | undefined {
  if (!id) return undefined
  return HERO_ARCHETYPES.find((hero) => hero.id === id)
}

export function pickRandomArchetype(
  excludeId?: string,
  random: () => number = Math.random,
): HeroArchetype {
  let pool = HERO_ARCHETYPES.filter((hero) => hero.id !== excludeId)
  if (pool.length === 0) pool = [...HERO_ARCHETYPES]
  let sample = random()
  if (!Number.isFinite(sample)) sample = 0
  if (sample < 0) sample = 0
  if (sample >= 1) sample = 0.999999
  const index = Math.floor(sample * pool.length)
  return pool[index] ?? pool[0]!
}

export function heroAppearance(hero: HeroArchetype): HeroAppearanceBundle {
  const appearance = presetAppearance(hero.appearancePresetId)
  const legacy = presetLegacyLook(hero.appearancePresetId)
  return {
    race: lineageToCharacterRace(appearance.lineage),
    appearance,
    legacy,
  }
}