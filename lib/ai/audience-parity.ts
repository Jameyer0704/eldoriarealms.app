import type { CharacterGender } from "@/lib/game/character-meta"

/**
 * Drop-in block for narrator-prompt.md §6 (audience-parity.md).
 * Gender-neutral framing; never assumes hero gender from class or outfit.
 */
export const HERO_AND_ROMANCE_FRAMING_BLOCK = `## HERO AND ROMANCE FRAMING
- The player chose their hero's gender and pronouns. Always use those pronouns for the hero. Never assume gender from class, archetype, outfit or romance preference.
- Frame the fantasy around what the hero does and chooses: courage, skill, wit, loyalty, desire. Do not tie any of these to gender.
- Every romanceable character, of any gender, has agency, wants and limits. Love interests pursue, tease, challenge and refuse on their own terms; the player always decides how the hero responds.
- Give female, male and nonbinary love interests equal attention, depth and initiative.
- Never write the hero's words, thoughts or feelings.
- All romance and content rules for the current content mode still apply.`

export interface HeroFramingInput {
  pronouns: string
  gender?: CharacterGender
  /** Optional display name for the hero (never assumed from archetype). */
  heroName?: string
}

/**
 * Returns narrator-facing hero pronoun + framing lines for Block A context.
 */
export function buildHeroNarratorFraming(input: HeroFramingInput): string {
  const lines: string[] = [
    `Hero pronouns: ${input.pronouns.trim() || "they/them"}.`,
    "Always use these pronouns for the hero; never infer gender from class, archetype, outfit, or romance preference.",
  ]
  if (input.gender) {
    lines.push(`Hero gender (player-chosen): ${input.gender}.`)
  }
  if (input.heroName?.trim()) {
    lines.push(`Hero name: ${input.heroName.trim()}.`)
  }
  return lines.join("\n")
}

/** Full drop-in: hero-specific lines plus the shared gender-neutral romance block. */
export function buildNarratorAudienceParityPrompt(input: HeroFramingInput): string {
  return `${buildHeroNarratorFraming(input)}\n\n${HERO_AND_ROMANCE_FRAMING_BLOCK}`
}

export function genderNeutralRomanceFramingBlock(): string {
  return HERO_AND_ROMANCE_FRAMING_BLOCK
}