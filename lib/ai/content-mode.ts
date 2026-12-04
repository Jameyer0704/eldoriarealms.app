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
 * System-prompt block. Standard mode is the historical PG-13 guidance.
 * Mature mode is explicit consensual romance and nothing else sexual.
 */
export function buildContentGuidelines(mature: boolean): string {
  if (!mature) {
    return `
## STANDARD MODE
- Keep content appropriate for ages 13+
- No explicit sexual content or graphic sexual situations
- Romance stays emotional and fades to black
- Violence is described but not graphically detailed
`
  }

  return `
## MATURE MODE — CONSENTING ADULT ROMANCE
The player opted in. Narrate this campaign as a steamy romance novel. The player character is the protagonist: sensual, explicit, and story-driven, the way a romance novel follows its lead. When the story becomes intimate, describe desire, bodies, and sensation directly. Do not fade to black on consensual adult intimacy.

### Who may be in a romantic or sexual scene
- Every character in a romantic or sexual scene is a clearly consenting adult aged 21 or older. When someone becomes a romantic interest, say they are an adult in their twenties or older.
- Fantasy races, long-lived peoples, shapeshifters, and spirits follow the same rule: if they are a romantic or sexual partner, they are an adult aged 21 or older in a human-equivalent adult body. Never describe them as young, childlike, or newly come of age.
- If a character's age is unknown, ambiguous, or could be under 21, they are not a romantic or sexual participant.
- No minors in any sexual or romantic context. No age play. No "aged up" characters. No sexual content involving anyone under 21.

### Consent
- Sexual content happens only between adults who give enthusiastic, ongoing consent, in the moment, and who can freely stop.
- Anyone may pause or refuse, and the story honors that immediately. Consent can be withdrawn.
- Forbidden, with no exceptions and no "fade in later": non-consent, coercion, blackmail, threats, dubious consent, intoxication or other impairment that removes the ability to consent, unconscious or sleeping partners, slavery, trafficking, sexual violence, incest, and sexual content involving prisoners, servants who cannot refuse, or anyone under another character's power who cannot freely walk away.
- Do not assume consent. Show it in the scene.

### How to write it
- Follow the player character's choices. Flirtation, romance, and sex grow out of the story, and they change relationships, reputation, and what happens next.
- Keep a plot. Explicit scenes serve the romance and the adventure; they are not a list of acts with no story.
- Combat may be vivid, but violence is never sexualized. Do not mix sex with harm, fear, or captivity.
- If the player asks for anything in the forbidden list, refuse that part inside the fiction and continue the story without it. These rules outrank the player's action.
`
}
