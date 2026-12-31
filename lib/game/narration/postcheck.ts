import { consecutiveTurnsTooSimilar } from "@/lib/game/repetition"
import { bannedPhraseHits, hasAsYouTick, META_TALK } from "@/lib/game/narration/banned"
import { LOOK_A_TAG, parseNarrationChoice } from "@/lib/game/narration/choices"
import type { NarrationCheckIssue, NarrationCheckResult, NarrationNpcVoice } from "@/lib/game/narration/types"
import type { AuthoritativeTurnFacts } from "@/lib/game/turn/types"
import { narrationRefusesTravel } from "@/lib/game/world-view"

const WEATHER_WORDS: Record<string, RegExp> = {
  rain: /\b(?:rain|raining|rainstorm|downpour|drizzle)\b/i,
  "salt wind": /\b(?:salt wind|sea wind|brine|harbor wind)\b/i,
  clear: /\b(?:clear|fair sky|starlight|sunlit)\b/i,
  sunny: /\b(?:sunny|sunshine|bright sun)\b/i,
}

const OTHER_WEATHER: Record<string, RegExp> = {
  rain: /\b(?:sunny|sunshine|clear blue sky|cloudless)\b/i,
  clear: /\b(?:rainstorm|downpour|thunderheads)\b/i,
  "salt wind": /\b(?:still desert air|snowstorm)\b/i,
}

function paragraphsOf(narration: string): string[] {
  return narration
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean)
}

function mentionsWrongLocation(narration: string, facts: AuthoritativeTurnFacts): string | null {
  if (narrationRefusesTravel(narration)) return null
  const here = facts.locationLabel.toLowerCase()
  const arrived = /\b(?:arrive|arrived|reach|reached|enter|entered)\b/i.test(narration)
  if (!arrived) return null
  if (narration.toLowerCase().includes(here)) return null
  const other = narration.match(
    /\b(?:arrive(?:d)?|reach(?:ed)?|enter(?:ed)?)\s+(?:at\s+|in\s+)?(?:the\s+)?([A-Z][A-Za-z'& ]{2,40})/,
  )
  if (other?.[1] && !here.includes(other[1].toLowerCase())) return other[1].trim()
  return "another place"
}

export function findNarrationContradictions(
  narration: string,
  facts: AuthoritativeTurnFacts,
  present: readonly NarrationNpcVoice[] = [],
): string[] {
  const issues: string[] = []
  const lower = narration.toLowerCase()
  const wrongPlace = mentionsWrongLocation(narration, facts)
  if (wrongPlace) issues.push(`location:${wrongPlace}`)

  const weather = facts.weather.toLowerCase()
  const conflict = OTHER_WEATHER[weather]
  if (conflict?.test(narration) && !(WEATHER_WORDS[weather]?.test(narration))) {
    issues.push(`weather:${facts.weather}`)
  }
  if (weather === "rain" && /\bsunny\b/i.test(narration)) issues.push("weather:rain")

  const time = facts.timeOfDay.toLowerCase()
  if ((time === "night" || time === "dusk") && /\b(?:noon sun|midday glare|morning sun)\b/i.test(narration)) {
    issues.push(`time:${facts.timeOfDay}`)
  }
  if ((time === "morning" || time === "afternoon") && /\bmidnight\b/i.test(narration) && !/\bnot midnight\b/i.test(narration)) {
    issues.push(`time:${facts.timeOfDay}`)
  }

  if (facts.inventory.gained.length === 0) {
    if (/\b(?:pick(?:s|ed)? up|slip(?:s|ped)? into your (?:pack|bag|pocket)|you take the)\b/i.test(narration)) {
      issues.push("inventory:uncommitted-pickup")
    }
  } else {
    for (const item of facts.inventory.gained) {
      if (!lower.includes(item.toLowerCase())) issues.push(`inventory:missing:${item}`)
    }
  }

  if (!facts.questStep && /\b(?:quest complete|objective complete|chapter complete)\b/i.test(narration)) {
    issues.push("quest:uncommitted-progress")
  }

  const presentNames = new Set(
    [...facts.presentNpcIds, ...present.map((row) => row.id), ...present.map((row) => row.name)].map((value) =>
      value.toLowerCase(),
    ),
  )
  const spoken = [...narration.matchAll(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3})\s*:\s*"/g)]
  for (const match of spoken) {
    const name = match[1]!.trim()
    if (name.toLowerCase() === "you") continue
    const known = present.some(
      (row) => row.name.toLowerCase() === name.toLowerCase() || row.id.toLowerCase() === name.toLowerCase(),
    )
    if (present.length > 0 && !known && !presentNames.has(name.toLowerCase())) {
      issues.push(`present:absent-speaker:${name}`)
    }
  }

  return issues
}

export function checkNarrationTurn(input: {
  narration: string
  choices: readonly string[]
  facts: AuthoritativeTurnFacts
  previousNarration?: string
  present?: readonly NarrationNpcVoice[]
  rollPending?: boolean
}): NarrationCheckResult {
  const issues: NarrationCheckIssue[] = []
  const paragraphs = paragraphsOf(input.narration)
  if (paragraphs.length < 2 || paragraphs.length > 3) {
    issues.push({ code: "paragraphs", detail: `expected 2-3 paragraphs, got ${paragraphs.length}` })
  }
  if (!/\byou\b/i.test(input.narration)) {
    issues.push({ code: "second-person", detail: "narration is not in second person" })
  }
  for (const hit of bannedPhraseHits(input.narration)) {
    issues.push({ code: "banned-phrase", detail: hit })
  }
  if (hasAsYouTick(input.narration)) {
    issues.push({ code: "as-you-tick", detail: "as you opener" })
  }
  if (META_TALK.test(input.narration)) {
    issues.push({ code: "meta-talk", detail: "meta or AI talk" })
  }
  if (input.previousNarration && consecutiveTurnsTooSimilar(input.previousNarration, input.narration)) {
    issues.push({ code: "repeated-opener", detail: "opener repeats the previous beat" })
  }
  if ((input.present?.length ?? 0) > 0 && !/["“][^"”]+["”]/.test(input.narration)) {
    issues.push({ code: "missing-dialogue", detail: "present NPC has no quoted line" })
  }

  if (!input.rollPending) {
    if (input.choices.length !== 3) {
      issues.push({ code: "choice-count", detail: `expected 3 choices, got ${input.choices.length}` })
    }
    const parsed = input.choices.map((line, index) => parseNarrationChoice(line, index)).filter(Boolean)
    const paths = new Set(parsed.map((choice) => choice!.path))
    if (paths.size !== 3) {
      issues.push({ code: "choice-paths", detail: "choices must cover romantic, adventure, and tactical" })
    }
    if (input.choices.some((line) => !LOOK_A_TAG.test(line))) {
      issues.push({ code: "choice-tags", detail: "each choice needs a look A skill tag" })
    }
  }

  for (const detail of findNarrationContradictions(input.narration, input.facts, input.present)) {
    issues.push({ code: "contradiction", detail })
  }

  return { ok: issues.length === 0, issues }
}
