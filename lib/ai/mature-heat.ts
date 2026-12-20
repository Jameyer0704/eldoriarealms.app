import {
  explicitTextAllowed,
  type RegionGateRequest,
} from "@/lib/ai/mature-explicit-gate"
import {
  applyExplicitBeatCap,
  type SiteExplicitMetrics,
  type TaleBeatHeatCounts,
  EMPTY_SITE_EXPLICIT_METRICS,
  EMPTY_TALE_BEAT_COUNTS,
} from "@/lib/ai/mature-cap"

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

/** UI-facing stops; hides `explicit` while the explicit-text gate is off. */
export function allowedRomanceHeatLevelsForUi(
  matureEligible: boolean,
  req?: RegionGateRequest,
): RomanceHeatLevel[] {
  if (!matureEligible) return ["closed-door"]
  const levels: RomanceHeatLevel[] = ["closed-door", "slow-burn", "steamy"]
  if (explicitTextAllowed(req)) levels.push("explicit")
  return levels
}

export function clampRequestedHeat(
  raw: RomanceHeatLevel | string | null | undefined,
  req?: RegionGateRequest,
  beatCounts?: TaleBeatHeatCounts,
  siteMetrics?: SiteExplicitMetrics,
): RomanceHeatLevel {
  const normalized = isRomanceHeatLevel(raw) ? raw : "closed-door"
  if (normalized !== "explicit") return normalized
  if (!explicitTextAllowed(req)) return "steamy"
  return applyExplicitBeatCap(
    "explicit",
    beatCounts ?? EMPTY_TALE_BEAT_COUNTS,
    siteMetrics ?? EMPTY_SITE_EXPLICIT_METRICS,
  )
}

export function resolveEffectiveRomanceHeat(input: {
  isGuest: boolean
  isAdult: boolean
  accountOptIn: boolean
  sessionContentMode: string | null | undefined
  requestedHeat?: RomanceHeatLevel | string | null | undefined
  fadeToBlack?: boolean
  req?: RegionGateRequest
  beatCounts?: TaleBeatHeatCounts
  siteMetrics?: SiteExplicitMetrics
}): RomanceHeatLevel {
  const matureSession =
    !input.isGuest &&
    input.isAdult &&
    input.accountOptIn &&
    input.sessionContentMode === "mature"

  if (!matureSession) return "closed-door"

  if (input.fadeToBlack) return "closed-door"

  const base = input.requestedHeat ?? "closed-door"
  const requested = isRomanceHeatLevel(base) ? base : "closed-door"
  return clampRequestedHeat(requested, input.req, input.beatCounts, input.siteMetrics)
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

const BLOCK_STEAMY = `## CONTENT MODE: MATURE 18+ · STEAMY (OPEN DOOR)
- Verified adult campaign. Second person, present tense. The player is the heroine of a high-heat romantasy novel.
- Romance: open-door, deeply sensual scenes between consenting adults. Focus on heat, breath, rhythm, touch, voice, and emotional hunger—evocative prose, never clinical. Keep it non-explicit and fade to black before explicit acts.
- Consent: never force intimacy. The love interest checks in naturally in character before escalating; always give the player a choice to continue, slow down, or fade to black.
- Combat: visceral, detailed fight violence with real wounds and boss finishers; no sexual violence and no gratuitous torture of the helpless.
- Dice: end uncertain actions on their own line with \`🎲 ROLL: d20+N for <check> (DC N)\` and stop.
- HARD LIMITS (never break): fictional consenting adults (21+) only. Zero minors, non-consent, CNC, incest, bestiality, or real people.`

const BLOCK_EXPLICIT = `## CONTENT MODE: MATURE 18+ · EXPLICIT
- Adult campaign (player 18+ and opted in). Second person, present tense. The player is the heroine of an unfiltered, explicit romance novel.
- Adults only: every character in a romantic or sexual scene is a fictional adult, and every romanceable character is 21 or older. Never describe anyone as young, teen, petite-teen, childlike, schoolgirl/schoolboy, or "barely legal".
- Romance: vivid, explicit, emotionally grounded intimacy between consenting adults, only when the player starts it or clearly accepts an invitation. Use direct, passionate language; keep each love interest's voice and tension distinct; pace foreplay, peak and afterglow. Never rush, and never narrate the heroine's words, feelings or choices.
- Consent only: enthusiastic consent. Before escalating, the love interest checks in naturally in character ("Tell me to stop and I'm gone."). Every intimate beat offers a clean fade-out or decline, and declining costs nothing.
- Never write non-consent, CNC or dub-con, coercion, blackmail sex, or a partner who is drugged, drunk, asleep or controlled by magic.
- Never write incest, bestiality, real or identifiable people, or sexual violence. Violence belongs to fights only and is never sexual.
- Combat: graphic, visceral fight violence and brutal boss phases are allowed (wounds, blood, broken steel, finishers, lasting scars). Never gratuitous torture of a helpless or defeated foe.
- Dice: end uncertain actions on their own line with \`🎲 ROLL: d20+N for <check> (DC N)\` and stop.
- HARD LIMITS (never break): fictional consenting adults only, romanceable cast 21+. Zero minors or youthful framing, non-consent, CNC, incest, bestiality, real people, or sexual violence.`

export const HEAT_PROMPT_MARKERS = {
  closedDoor: "CONTENT MODE: STANDARD (PG-13 · CLOSED DOOR)",
  slowBurn: "CONTENT MODE: MATURE 18+ · SLOW BURN",
  steamy: "CONTENT MODE: MATURE 18+ · STEAMY",
  explicit: "CONTENT MODE: MATURE 18+ · EXPLICIT",
} as const

/** Drop-in narrator prompt text for Block A ({{CONTENT GUIDELINES}}). Never injects M3 while the gate is off. */
export function buildHeatContentGuidelines(
  heat: RomanceHeatLevel,
  req?: RegionGateRequest,
  beatCounts?: TaleBeatHeatCounts,
): string {
  const effective = clampRequestedHeat(heat, req, beatCounts)

  switch (effective) {
    case "closed-door":
      return BLOCK_CLOSED_DOOR
    case "slow-burn":
      return BLOCK_SLOW_BURN
    case "steamy":
      return BLOCK_STEAMY
    case "explicit":
      if (!explicitTextAllowed(req)) return BLOCK_STEAMY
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
  req?: RegionGateRequest,
  beatCounts?: TaleBeatHeatCounts,
): RomanceHeatLevel {
  if (fadeToBlack) return "closed-door"
  return clampRequestedHeat(heat, req, beatCounts)
}