import type { StoryBackgroundId, StoryHeart } from "@/lib/game/story-picks"
import type { CharacterAppearance } from "@/lib/game/appearance"
import { formatAppearanceSummary, parseAppearance } from "@/lib/game/appearance"
import { parseHeroSelection, type HeroSelection } from "@/lib/content/hero"

export const CHARACTER_META_PREFIX = "__char_meta:"

export type CharacterGender = "woman" | "man" | "nonbinary"
export type LoveInterestPreference = "women" | "men" | "anyone" | "story-first"

export interface CharacterMeta {
  gender: CharacterGender
  pronouns: string
  hair: string
  eyes: string
  skinTone?: string
  style: string
  palette?: string
  archetypeTitle: string
  /** Story archetype id for default art (`archetype.{id}`). */
  archetypeId?: string
  /** Player-specific portrait URL from creation (optional). */
  portraitUrl?: string
  loveInterest?: LoveInterestPreference
  storyBackground?: StoryBackgroundId
  storyHeart?: StoryHeart
  appearance?: CharacterAppearance
  hero?: HeroSelection
  /** Optional walking sprite palette, in skin / hair / cloak order. */
  harborLook?: string
  /**
   * Chosen accessory layer. `null` means the player picked None.
   * Omit the field to keep the archetype default.
   */
  accessoryId?: string | null
}

export type { CharacterAppearance } from "@/lib/game/appearance"

export function defaultPronounsForGender(gender: CharacterGender): string {
  switch (gender) {
    case "man":
      return "he/him"
    case "nonbinary":
      return "they/them"
    case "woman":
    default:
      return "she/her"
  }
}

export function genderDisplayLabel(gender: CharacterGender | undefined): string {
  switch (gender) {
    case "man":
      return "man"
    case "nonbinary":
      return "nonbinary person"
    case "woman":
      return "woman"
    default:
      return "adventurer"
  }
}

export function encodeCharacterMeta(conditions: string[] | undefined, meta: CharacterMeta): string[] {
  const rest = (conditions ?? []).filter((entry) => !entry.startsWith(CHARACTER_META_PREFIX))
  const safe = { ...meta, harborLook: parseHarborLook(meta.harborLook) }
  return [...rest, `${CHARACTER_META_PREFIX}${JSON.stringify(safe)}`]
}

function parseHarborLook(raw: unknown): string | undefined {
  return typeof raw === "string" && /^[0-3]{3}(?:[0-3]{9})?$/.test(raw) ? raw : undefined
}

export function characterMetaFromConditions(conditions: string[] | undefined): CharacterMeta | null {
  if (!conditions?.length) return null
  const raw = conditions.find((entry) => entry.startsWith(CHARACTER_META_PREFIX))
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw.slice(CHARACTER_META_PREFIX.length)) as Partial<CharacterMeta>
    if (!parsed.pronouns || !parsed.hair || !parsed.eyes || !parsed.style) return null
    const appearance = parseAppearance(parsed.appearance)
    const meta: CharacterMeta = {
      gender: parsed.gender ?? "woman",
      pronouns: parsed.pronouns,
      hair: parsed.hair,
      eyes: parsed.eyes,
      skinTone: parsed.skinTone,
      style: parsed.style,
      palette: parsed.palette,
      archetypeTitle: parsed.archetypeTitle ?? "",
      archetypeId: parsed.archetypeId,
      portraitUrl: parsed.portraitUrl,
      loveInterest: parsed.loveInterest ?? "anyone",
      storyBackground: parsed.storyBackground,
      storyHeart: parsed.storyHeart,
    }
    if (appearance) meta.appearance = appearance
    const look = parseHarborLook(parsed.harborLook)
    if (look) meta.harborLook = look
    const hero = parseHeroSelection(parsed.hero)
    if (hero) meta.hero = hero
    if (parsed.accessoryId === null || typeof parsed.accessoryId === "string") {
      meta.accessoryId = parsed.accessoryId
    }
    return meta
  } catch {
    return null
  }
}

export function visibleConditions(conditions: string[] | undefined): string[] {
  return (conditions ?? []).filter((entry) => !entry.startsWith("__"))
}

export function formatAppearanceForPrompt(meta: CharacterMeta): string {
  if (meta.appearance) return formatAppearanceSummary(meta)
  const skin = meta.skinTone ? `${meta.skinTone} skin, ` : ""
  const palette = meta.palette ? `${meta.palette} palette, ` : ""
  const genderLine = meta.gender ? `${genderDisplayLabel(meta.gender)}, ` : ""
  return `${genderLine}${skin}${meta.hair} hair, ${meta.eyes} eyes, ${palette}${meta.style.toLowerCase()} outfit vibe`
}

export function formatGenderForPortrait(meta: CharacterMeta): string {
  switch (meta.gender) {
    case "man":
      return "adult fantasy romance hero portrait, man clearly 21+"
    case "nonbinary":
      return "adult fantasy romance protagonist portrait, nonbinary person clearly 21+"
    case "woman":
    default:
      return "adult fantasy romance heroine portrait, woman clearly 21+"
  }
}

/** DM guidance for PG-13 flirtation and mature romance arcs. */
export function buildRomancePreferenceGuidance(meta: CharacterMeta | null, mature: boolean): string {
  if (!meta) return ""
  const pref = meta.loveInterest ?? "anyone"
  const prefLine =
    pref === "men"
      ? "When introducing romantic or flirtatious NPCs (consenting fictional adults 21+), lean toward men the protagonist might connect with."
      : pref === "women"
        ? "When introducing romantic or flirtatious NPCs (consenting fictional adults 21+), lean toward women the protagonist might connect with."
        : "When introducing romantic or flirtatious NPCs (consenting fictional adults 21+), any gender is welcome—follow chemistry and the story."

  const tone = mature
    ? "Romance requires consenting fictional adults 21+ and must respect the current content ceiling."
    : "In standard mode, keep romance PG-13: chemistry, tension, and emotion—no explicit sex or nudity."

  return `
### PROTAGONIST IDENTITY & ROMANCE
- The active player is a ${genderDisplayLabel(meta.gender)}; use pronouns **${meta.pronouns}** in narration and NPC address.
- ${prefLine}
- ${tone}
`
}

export function formatCharacterIdentityForPrompt(
  name: string,
  meta: CharacterMeta | null,
  archetypeLine?: string,
): string {
  const parts = [name]
  if (meta) parts.push(`(${meta.pronouns}, ${genderDisplayLabel(meta.gender)})`)
  if (archetypeLine) parts.push(archetypeLine)
  return parts.join(" ")
}
