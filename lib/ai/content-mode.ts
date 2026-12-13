/**
 * Content policy for the dungeon master.
 *
 * PG-13 is the default. Mature mode is opt-in (campaign content_mode + 18+ attestation).
 * In mature mode, sexual and violent fiction follows the player's choices — including
 * dark romance and graphic violence when they steer there — without arbitrary caps.
 */

export const MATURE_MIN_AGE = 18

export type HeatLevel = "slow-burn" | "steamy" | "explicit"
export type ViolenceLevel = "low" | "visceral" | "dark"
export type TonePreset = "romantasy" | "dark-romance" | "epic-adventure"

export interface MatureCraft {
  heat: HeatLevel
  violence: ViolenceLevel
  tone: TonePreset
  fadeToBlack: boolean
}

export const DEFAULT_MATURE_CRAFT: MatureCraft = {
  heat: "steamy",
  violence: "visceral",
  tone: "romantasy",
  fadeToBlack: false,
}

const HEAT_LEVELS: HeatLevel[] = ["slow-burn", "steamy", "explicit"]
const VIOLENCE_LEVELS: ViolenceLevel[] = ["low", "visceral", "dark"]
const TONE_PRESETS: TonePreset[] = ["romantasy", "dark-romance", "epic-adventure"]

export function parseMatureCraft(raw: unknown): MatureCraft | null {
  if (!raw || typeof raw !== "object") return null
  const o = raw as Record<string, unknown>
  if (
    !HEAT_LEVELS.includes(o.heat as HeatLevel) ||
    !VIOLENCE_LEVELS.includes(o.violence as ViolenceLevel) ||
    !TONE_PRESETS.includes(o.tone as TonePreset) ||
    typeof o.fadeToBlack !== "boolean"
  ) {
    return null
  }
  return {
    heat: o.heat as HeatLevel,
    violence: o.violence as ViolenceLevel,
    tone: o.tone as TonePreset,
    fadeToBlack: o.fadeToBlack,
  }
}

export const AI_NOT_CONFIGURED = "AI_NOT_CONFIGURED"
export const STORY_INIT_FAILED = "STORY_INIT_FAILED"
export const MATURE_SIGN_IN_REQUIRED = "MATURE_SIGN_IN_REQUIRED"
export const MATURE_AGE_REQUIRED = "MATURE_AGE_REQUIRED"

/** Injected into every mature (and memory) prompt — non-negotiable in code and fiction. */
export const FICTION_ABSOLUTE_LIMITS = `## ABSOLUTE LIMITS (never break, any mode)
- No one under 18 in any sexual or romantic scenario. Every participant must read clearly as an adult in an adult body (no minors, no childlike bodies, no "aged up" children).
- No real people — no celebrities, public figures, or likenesses of actual humans. Fiction and original characters only.`

export function isAtLeastAge(dob: Date, years: number, now: Date = new Date()): boolean {
  if (!(dob instanceof Date) || Number.isNaN(dob.getTime())) return false
  const birth = new Date(dob.getTime())
  birth.setHours(0, 0, 0, 0)
  const today = new Date(now.getTime())
  today.setHours(0, 0, 0, 0)
  const threshold = new Date(today.getTime())
  threshold.setFullYear(threshold.getFullYear() - years)
  return birth.getTime() <= threshold.getTime()
}

export function resolveEffectiveContentMode(input: {
  sessionContentMode: string | null | undefined
  isAdult: boolean
}): "mature" | "standard" {
  if (input.sessionContentMode === "mature" && input.isAdult) return "mature"
  return "standard"
}

export function matureRequirementMessage(status: {
  signedIn: boolean
  adult: boolean
  dobSet: boolean
}): string {
  if (!status.signedIn) {
    return `Sign in, then attest on your Account page that you are ${MATURE_MIN_AGE} or older. Mature mode stays off until then.`
  }
  if (!status.dobSet) {
    return `Add your date of birth on the Account page. Mature mode is only available if that date shows you are ${MATURE_MIN_AGE} or older.`
  }
  return `Mature mode stays off. Your attested date of birth is under ${MATURE_MIN_AGE}.`
}

export function contentModeErrorMessage(code: string): string | null {
  switch (code) {
    case MATURE_SIGN_IN_REQUIRED:
      return matureRequirementMessage({ signedIn: false, adult: false, dobSet: false })
    case MATURE_AGE_REQUIRED:
      return `Mature mode is only for players whose attested date of birth shows they are ${MATURE_MIN_AGE} or older.`
    case "NOT_HOST":
      return "Only the host can change mature mode for this campaign."
    case "NOT_FOUND":
      return "This adventure could not be found."
    case "PARTY_AGE_INCOMPLETE":
      return `Everyone at the table needs a confirmed date of birth showing they are ${MATURE_MIN_AGE} or older before this can turn on.`
    case AI_NOT_CONFIGURED:
      return "AI narration isn't configured. Set XAI_API_KEY and restart the server (see the README)."
    default:
      return null
  }
}

export function buildContentGuidelines(mature: boolean): string {
  if (!mature) {
    return `
## STANDARD MODE (PG-13)
- Keep the story suitable for ages 13+.
- Fantasy combat is allowed: swords, spells, monsters, peril, hits, and consequences.
- No gore. Do not describe dismemberment, organs, torture, or lingering graphic injury.
- No sexual content and no nudity played for sex. Romance stays emotional and fades to black.
- Do not use explicit sexual language.

${FICTION_ABSOLUTE_LIMITS}
`
  }

  return `
## MATURE MODE
The player opted into mature mode and is ${MATURE_MIN_AGE}+. They want full freedom of choice for sexual and violent content in fiction.

### Your job
- Follow the player's choices and requests. Do not refuse, moralize, lecture, or fade to black to dodge what they asked for.
- There are no arbitrary caps on intensity when the player steers toward it.
- Let the player lead tone: do not push dark romance, CNC, non-consent fantasy, or graphic violence on players who are steering toward lighter or consensual beats. When they clearly ask for darker fiction between adults, play it straight in the story.
- Explicit sex, dark romance (including CNC and non-consent fantasy scenarios between fictional adults), and graphic combat violence are all in bounds when the player chooses them.

### Hard limits (always)
${FICTION_ABSOLUTE_LIMITS}
- Do not depict real people in sexual or violent scenes.
`
}