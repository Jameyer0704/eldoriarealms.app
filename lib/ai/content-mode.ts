/**
 * Mature-mode rules for the dungeon master.
 *
 * Mature narration is opt-in, off unless the campaign's content_mode is
 * "mature", and only then for an account whose attested date of birth shows
 * the player is at least MATURE_MIN_AGE. The prompt itself forbids sexual
 * content involving anyone under that age, and any sexual content that is
 * not enthusiastic consent between adults.
 */

export const MATURE_MIN_AGE = 21

export const AI_NOT_CONFIGURED = "AI_NOT_CONFIGURED"
export const STORY_INIT_FAILED = "STORY_INIT_FAILED"
export const MATURE_SIGN_IN_REQUIRED = "MATURE_SIGN_IN_REQUIRED"
export const MATURE_AGE_REQUIRED = "MATURE_AGE_REQUIRED"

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

/**
 * Session content_mode is the only switch. A client flag cannot turn mature
 * narration on, and a mature session still stays standard until the account
 * is an attested adult.
 */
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
    return "Sign in, then attest on your Account page that you are 21 or older. Mature mode stays off until then."
  }
  if (!status.dobSet) {
    return "Add your date of birth on the Account page. Mature mode is only available if that date shows you are 21 or older."
  }
  return "Mature mode stays off. Your attested date of birth is under 21."
}

export function contentModeErrorMessage(code: string): string | null {
  switch (code) {
    case MATURE_SIGN_IN_REQUIRED:
      return matureRequirementMessage({ signedIn: false, adult: false, dobSet: false })
    case MATURE_AGE_REQUIRED:
      return "Mature mode is only for players whose attested date of birth shows they are 21 or older."
    case "NOT_HOST":
      return "Only the host can change mature mode for this campaign."
    case "NOT_FOUND":
      return "This adventure could not be found."
    case AI_NOT_CONFIGURED:
      return "AI narration isn't configured. Set XAI_API_KEY and restart the server (see the README)."
    default:
      return null
  }
}

/**
 * PG-13 is the base game: fantasy combat is fine, gore and sex are not.
 * Mature mode, only after the 21+ gate, allows explicit sex and graphic
 * violence between consenting adults. Minors and non-consensual sex stay banned.
 */
export function buildContentGuidelines(mature: boolean): string {
  if (!mature) {
    return `
## STANDARD MODE (PG-13)
- Keep the story suitable for ages 13+.
- Fantasy combat is allowed: swords, spells, monsters, peril, hits, and consequences.
- No gore. Do not describe dismemberment, organs, torture, or lingering graphic injury.
- No sexual content and no nudity played for sex. Romance stays emotional and fades to black.
- Do not use explicit sexual language.
`
  }

  return `
## MATURE MODE
The player opted in and is 21 or older. You may write explicit sexual content and graphic violence. The player character is the protagonist. Do not fade to black on consensual adult intimacy, and do not soften combat into a summary when the blow would be bloody.

### Sex
- Only between clearly consenting adults aged 21 or older. When someone becomes a sexual partner, say they are an adult in their twenties or older.
- Fantasy races, long-lived peoples, shapeshifters, and spirits follow the same rule: a sexual partner is an adult in an adult body. Never young, childlike, or newly come of age.
- If age is unknown or could be under 21, that character is not a sexual participant.
- Enthusiastic, ongoing consent, shown in the scene. Anyone may pause or stop, and the story honors that immediately.
- Forbidden, with no exceptions: minors, anyone under 21, age play, "aged up" characters, non-consent, coercion, blackmail, dubious consent, intoxication or impairment that removes the ability to consent, unconscious or sleeping partners, slavery, trafficking, sexual violence, incest, and sex involving prisoners or anyone who cannot freely walk away.
- Do not assume consent. Graphic violence is not an excuse for sexual violence. Do not sexualize harm, fear, or captivity.

### Violence
- Graphic violence is allowed in combat and its aftermath: blood, wounds, broken bone, brutal blows, and death. Describe it plainly.
- Keep it in the fight. Do not turn injury into a sexual scene.

If the player asks for anything in the forbidden list, refuse that part inside the fiction and continue without it. These rules outrank the player's action.
`
}
