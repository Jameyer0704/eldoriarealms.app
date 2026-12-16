import type { Player } from "@/lib/types"
import type { CharacterMeta } from "@/lib/game/character-meta"

export type StoryBackgroundId = "noble" | "scholar" | "shadow" | "wanderer" | "devoted" | "everyfolk"
export type StoryHeart = "kind" | "balanced" | "ruthless"

export interface StoryBackgroundPick {
  id: StoryBackgroundId
  label: string
  /** Canonical row stored on `players.background` */
  dbBackground: string
  skill: string
  skillBonus: number
  effect: string
}

export interface StoryHeartPick {
  id: StoryHeart
  label: string
  effect: string
}

export const STORY_BACKGROUNDS: StoryBackgroundPick[] = [
  {
    id: "noble",
    label: "Noble",
    dbBackground: "Noble",
    skill: "Persuasion",
    skillBonus: 2,
    effect: "+2 charm checks; courtiers and nobles know your house",
  },
  {
    id: "scholar",
    label: "Scholar",
    dbBackground: "Sage",
    skill: "Investigation",
    skillBonus: 2,
    effect: "+2 investigation; sages and librarians take you seriously",
  },
  {
    id: "shadow",
    label: "Shadow",
    dbBackground: "Criminal",
    skill: "Stealth",
    skillBonus: 2,
    effect: "+2 stealth; underworld contacts recognize you",
  },
  {
    id: "wanderer",
    label: "Wanderer",
    dbBackground: "Outlander",
    skill: "Survival",
    skillBonus: 2,
    effect: "+2 survival; travelers trust you on the road",
  },
  {
    id: "devoted",
    label: "Devoted",
    dbBackground: "Acolyte",
    skill: "Insight",
    skillBonus: 2,
    effect: "+2 insight; faithful NPCs offer shelter and counsel",
  },
  {
    id: "everyfolk",
    label: "Everyfolk",
    dbBackground: "Folk Hero",
    skill: "Persuasion",
    skillBonus: 2,
    effect: "+2 charm with common folk; villagers remember your name",
  },
]

export const STORY_HEARTS: StoryHeartPick[] = [
  {
    id: "kind",
    label: "Kind",
    effect: "NPCs warm up faster; choice chips lean helpful, gentle, and brave",
  },
  {
    id: "balanced",
    label: "Balanced",
    effect: "NPCs treat you fairly; choice chips mix heart and pragmatism",
  },
  {
    id: "ruthless",
    label: "Ruthless",
    effect: "NPCs stay wary; choice chips include hard bargains and bold risks",
  },
]

export const ARCHETYPE_DEFAULT_BACKGROUND: Record<string, StoryBackgroundId> = {
  enchantress: "noble",
  scholar: "scholar",
  shadow: "shadow",
  knight: "noble",
  wanderer: "wanderer",
  devoted: "devoted",
}

export function getStoryBackground(id: StoryBackgroundId): StoryBackgroundPick {
  return STORY_BACKGROUNDS.find((b) => b.id === id) ?? STORY_BACKGROUNDS[0]!
}

export function getStoryHeart(id: StoryHeart): StoryHeartPick {
  return STORY_HEARTS.find((h) => h.id === id) ?? STORY_HEARTS[1]!
}

export function findStoryBackgroundByDbName(name: string | null | undefined): StoryBackgroundPick | null {
  if (!name) return null
  const norm = name.trim().toLowerCase()
  return STORY_BACKGROUNDS.find((b) => b.dbBackground.toLowerCase() === norm || b.label.toLowerCase() === norm) ?? null
}

export function resolveStoryBackgroundId(meta: CharacterMeta | null, player: Player): StoryBackgroundId | null {
  if (meta?.storyBackground) return meta.storyBackground
  return findStoryBackgroundByDbName(player.background)?.id ?? null
}

export function resolveStoryHeart(meta: CharacterMeta | null, player: Player): StoryHeart | null {
  if (meta?.storyHeart) return meta.storyHeart
  const a = (player.alignment ?? "").trim().toLowerCase()
  if (a === "kind") return "kind"
  if (a === "balanced") return "balanced"
  if (a === "ruthless") return "ruthless"
  return null
}

/** Flat skill bonuses keyed by D&D skill name (e.g. Persuasion). */
export function backgroundSkillBonuses(meta: CharacterMeta | null, player: Player): Record<string, number> {
  const id = resolveStoryBackgroundId(meta, player)
  if (!id) return {}
  const pick = getStoryBackground(id)
  return { [pick.skill]: pick.skillBonus }
}

export function buildStoryBackgroundGuidance(meta: CharacterMeta | null, player: Player): string {
  const id = resolveStoryBackgroundId(meta, player)
  if (!id) return ""
  const pick = getStoryBackground(id)
  return `
### STORY BACKGROUND — ${pick.label.toUpperCase()}
${pick.effect}
Use this in narration: NPCs from that circle react accordingly. **Charm checks use the Persuasion modifier** below (includes the +${pick.skill === "Persuasion" ? pick.skillBonus : 0} background bonus when listed).
`
}

export function buildStoryHeartGuidance(meta: CharacterMeta | null, player: Player): string {
  const heart = resolveStoryHeart(meta, player)
  if (!heart) return ""
  const pick = getStoryHeart(heart)
  return `
### STORY HEART — ${pick.label.toUpperCase()}
${pick.effect}
If the scene supports optional [CHOICES], let this tone guide the wording. Never add actions just to match the tone.
`
}