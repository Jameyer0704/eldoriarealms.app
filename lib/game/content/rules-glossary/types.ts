/** Engine-agnostic glossary and onboarding copy. No renderer imports. */

export type GlossaryCategory =
  | "dice"
  | "checks"
  | "combat"
  | "character"
  | "exploration"
  | "controls"

export interface GlossaryEntry {
  id: string
  term: string
  aliases: string[]
  category: GlossaryCategory
  /** One short line for first-time tooltips. */
  short: string
  /** Plain-language glossary body. Still rules-accurate. */
  body: string
}

export type LearnTooltipId =
  | "d20"
  | "ability_check"
  | "ac"
  | "hp"
  | "advantage"
  | "saving_throw"

export type GuidanceMode = "story" | "balanced" | "tactical"

export type LearnControlScheme = "keyboard" | "gamepad" | "touch"
