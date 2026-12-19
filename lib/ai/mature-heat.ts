import { explicitContentAllowed } from "@/lib/ai/mature-explicit-gate"

export type RomanceHeatLevel = "closed-door" | "slow-burn" | "steamy" | "explicit"

export const ROMANCE_HEAT_STOPS: readonly RomanceHeatLevel[] = [
  "closed-door",
  "slow-burn",
  "steamy",
  "explicit",
] as const

const HEAT_SET = new Set<string>(ROMANCE_HEAT_STOPS)

export function isRomanceHeatLevel(raw: string | null | undefined): raw is RomanceHeatLevel {
  return typeof raw === "string" && HEAT_SET.has(raw)
}

/** UI-facing stops; never lists `explicit` while the legal gate is off. */
export function allowedRomanceHeatLevelsForUi(matureEligible: boolean): RomanceHeatLevel[] {
  if (!matureEligible) return ["closed-door"]
  const levels: RomanceHeatLevel[] = ["closed-door", "slow-burn", "steamy"]
  if (explicitContentAllowed()) levels.push("explicit")
  return levels
}

export function clampRequestedHeat(raw: RomanceHeatLevel | string | null | undefined): RomanceHeatLevel {
  const normalized = isRomanceHeatLevel(raw) ? raw : "closed-door"
  if (normalized === "explicit" && !explicitContentAllowed()) return "steamy"
  return normalized
}

export function resolveEffectiveRomanceHeat(input: {
  isGuest: boolean
  isAdult: boolean
  accountOptIn: boolean
  sessionContentMode: string | null | undefined
  requestedHeat?: RomanceHeatLevel | string | null | undefined
  fadeToBlack?: boolean
}): RomanceHeatLevel {
  const matureSession =
    !input.isGuest &&
    input.isAdult &&
    input.accountOptIn &&
    input.sessionContentMode === "mature"

  if (!matureSession) return "closed-door"

  if (input.fadeToBlack) return "closed-door"

  const requested = clampRequestedHeat(input.requestedHeat ?? "closed-door")
  if (requested === "explicit" && !explicitContentAllowed()) return "steamy"
  return requested
}

const BLOCK_CLOSED_DOOR = `## CONTENT MODE: STANDARD (PG-13 · CLOSED DOOR)
- Keep all narration suitable for ages 13+. Second person, present tense.
- Romance: emotionally charged banter, longing, embraces, and kisses are welcome. Fade to black warmly before sexual activity or nudity.
- Combat: dramatic fantasy action with real stakes and wounds, no gore or graphic mutilation.
- Dice: if an action is uncertain, end on its own final line with \`🎲 ROLL: d20+N for <check> (DC N)\` and stop.
- HARD LIMITS (never break): no minors in romantic/sexual scenes (all romanceable characters are 21+), no non-consent, no incest, no bestiality, no real people.`

const BLOCK_SLOW_BURN = `## CONTENT MODE: MATURE 18+ · SLOW BURN
- Verified adult campaign. Second person, present tense. Never write the heroine's words or decisions.
- Romance: lush, breathless romantasy tension—lingering hands, throats, collarbones, hushed confessions, heavy anticipation. Fade to black before explicit sexual acts.
- Consent: intimate escalation is always player-led with an in-character check-in and a clean option to fade out or step back.
- Combat: visceral fantasy fights (steel, blood, burns, scars) allowed; no sexual violence, no gratuitous torture of the helpless.
- Dice: end uncertain actions on their own line with \`🎲 ROLL: d20+N for <check> (DC N)\` and stop.
- HARD LIMITS (never break): fictional consenting adults (21+) only. Zero minors, non-consent, CNC, incest, bestiality, or real people.`

const BLOCK_STEAMY = `## CONTENT MODE: MATURE 18+ · STEAMY (OPEN DOOR · NON-EXPLICIT)
- Verified adult campaign. Second person, present tense. The player is the heroine of a high-heat romantasy novel.
- Romance: open-door, deeply sensual scenes between consenting adults—heat, breath, rhythm, touch, voice, and emotional hunger—with evocative prose, never clinical. Fade to black warmly before explicit sexual acts or intercourse on the page.
- Consent: never force intimacy. The love interest checks in naturally in character before escalating; always give the player a choice to continue, slow down, or fade to black.
- Combat: visceral, detailed fight violence with real wounds and boss finishers; no sexual violence and no gratuitous torture of the helpless.
- Dice: end uncertain actions on their own line with \`🎲 ROLL: d20+N for <check> (DC N)\` and stop.
- HARD LIMITS (never break): fictional consenting adults (21+) only. Zero minors, non-consent, CNC, incest, bestiality, or real people.`

const BLOCK_EXPLICIT = `## CONTENT MODE: MATURE 18+ · EXPLICIT
- Verified adult campaign. Second person, present tense. The player is the heroine of an unfiltered, steamy romance novel.
- Romance: vivid, explicit, emotionally resonant intimacy between consenting adults when the player initiates or accepts. Use direct, passionate language; keep each love interest's voice and tension distinct; pace foreplay, peak, and afterglow—never rush and never narrate the heroine's choices.
- Consent: enthusiastic consent only, with natural in-character check-ins and a clean exit/fade option at every beat.
- Combat: detailed, visceral combat violence and brutal boss phases allowed; never sexual violence, never gratuitous torture of the helpless.
- Dice: end uncertain actions on their own line with \`🎲 ROLL: d20+N for <check> (DC N)\` and stop.
- HARD LIMITS (never break): fictional consenting adults (21+) only. Zero minors, non-consent, CNC, incest, bestiality, or real people.`

export const HEAT_PROMPT_MARKERS = {
  closedDoor: "CONTENT MODE: STANDARD (PG-13 · CLOSED DOOR)",
  slowBurn: "CONTENT MODE: MATURE 18+ · SLOW BURN",
  steamy: "CONTENT MODE: MATURE 18+ · STEAMY",
  explicit: "CONTENT MODE: MATURE 18+ · EXPLICIT",
} as const

/** Drop-in narrator prompt text for Block A ({{CONTENT GUIDELINES}}). */
export function buildHeatContentGuidelines(heat: RomanceHeatLevel): string {
  const effective = clampRequestedHeat(heat)

  switch (effective) {
    case "closed-door":
      return BLOCK_CLOSED_DOOR
    case "slow-burn":
      return BLOCK_SLOW_BURN
    case "steamy":
      return BLOCK_STEAMY
    case "explicit":
      return BLOCK_EXPLICIT
    default: {
      const _exhaustive: never = effective
      return _exhaustive
    }
  }
}

/** Map legacy craft heat + fade flag into a romance heat stop. */
export function heatFromMatureCraft(
  heat: string,
  fadeToBlack: boolean,
): RomanceHeatLevel {
  if (fadeToBlack) return "closed-door"
  return clampRequestedHeat(heat)
}