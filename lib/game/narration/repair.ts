import { bannedPhraseHits, hasAsYouTick, META_TALK } from "@/lib/game/narration/banned"
import { findNarrationContradictions } from "@/lib/game/narration/postcheck"
import type { NarrationNpcVoice } from "@/lib/game/narration/types"
import type { AuthoritativeTurnFacts } from "@/lib/game/turn/types"

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean)
}

function joinParagraphs(parts: string[]): string {
  return parts.filter(Boolean).join("\n\n")
}

export function polishNarrationProse(narration: string): string {
  let text = narration.trim()
  if (!text) return text
  text = text.replace(/^(?:as you\b[^.!?]*[.!?]\s*)/i, "")
  text = text.replace(/([.!?]\s+)as you\b/gi, "$1")
  if (META_TALK.test(text)) {
    text = text
      .split(/(?<=[.!?])\s+/)
      .filter((sentence) => !META_TALK.test(sentence))
      .join(" ")
  }
  for (const phrase of bannedPhraseHits(text)) {
    if (phrase === "meta-talk") continue
    const pattern = new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "ig")
    text = text.replace(pattern, "")
  }
  return text.replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim()
}

function repairWeather(narration: string, facts: AuthoritativeTurnFacts): string {
  if (facts.weather.toLowerCase() === "rain") {
    return narration
      .replace(/\bsunny\b/gi, "rain-dark")
      .replace(/\bsunshine\b/gi, "rainlight")
      .replace(/\bclear blue sky\b/gi, "low rain clouds")
  }
  if (facts.weather.toLowerCase() === "clear") {
    return narration.replace(/\brainstorm\b/gi, "clear wind").replace(/\bdownpour\b/gi, "clear air")
  }
  return narration
}

function repairTime(narration: string, facts: AuthoritativeTurnFacts): string {
  const time = facts.timeOfDay.toLowerCase()
  if (time === "night" || time === "dusk") {
    return narration.replace(/\bnoon sun\b/gi, `${facts.timeOfDay} light`).replace(/\bmidday glare\b/gi, `${facts.timeOfDay} light`)
  }
  return narration
}

function repairLocation(narration: string, facts: AuthoritativeTurnFacts): string {
  return narration.replace(
    /\b(?:you )?(?:arrive|arrived|reach|reached|enter|entered)\s+(?:at\s+|in\s+)?(?:the\s+)?[A-Z][A-Za-z'& ]{2,40}/g,
    (match) => (match.toLowerCase().includes(facts.locationLabel.toLowerCase()) ? match : `You remain at ${facts.locationLabel}`),
  )
}

function repairInventory(narration: string, facts: AuthoritativeTurnFacts): string {
  let text = narration
  if (facts.inventory.gained.length === 0) {
    text = text.replace(
      /[^.!?]*\b(?:pick(?:s|ed)? up|slip(?:s|ped)? into your (?:pack|bag|pocket)|you take the)\b[^.!?]*[.!?]?/gi,
      "",
    )
  } else {
    for (const item of facts.inventory.gained) {
      if (!text.toLowerCase().includes(item.toLowerCase())) {
        text = `${text.trim()}\n\nThe ${item} is in your keeping now, committed before this beat.`.trim()
      }
    }
  }
  return text
}

function repairPresence(narration: string, present: readonly NarrationNpcVoice[]): string {
  if (present.length === 0) return narration
  const allowed = new Set(present.map((row) => row.name.toLowerCase()))
  return narration.replace(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3})\s*:\s*"[^"]*"/g, (match, name: string) =>
    allowed.has(name.toLowerCase()) ? match : "",
  )
}

function fitParagraphs(narration: string): string {
  const parts = splitParagraphs(narration)
  if (parts.length >= 2 && parts.length <= 3) return joinParagraphs(parts)
  if (parts.length === 1) {
    const sentences = parts[0]!.split(/(?<=[.!?])\s+/).filter(Boolean)
    if (sentences.length >= 2) {
      const mid = Math.ceil(sentences.length / 2)
      return joinParagraphs([sentences.slice(0, mid).join(" "), sentences.slice(mid).join(" ")])
    }
    return joinParagraphs([parts[0]!, "The scene holds on that detail, waiting for your next move."])
  }
  if (parts.length > 3) return joinParagraphs([parts[0]!, parts[1]!, parts.slice(2).join(" ")])
  return narration
}

export function repairNarrationAgainstFacts(
  narration: string,
  facts: AuthoritativeTurnFacts,
  present: readonly NarrationNpcVoice[] = [],
): { narration: string; repaired: boolean } {
  const original = narration.trim()
  let text = polishNarrationProse(original)
  const contradictions = findNarrationContradictions(text, facts, present)
  if (contradictions.some((row) => row.startsWith("weather:"))) text = repairWeather(text, facts)
  if (contradictions.some((row) => row.startsWith("time:"))) text = repairTime(text, facts)
  if (contradictions.some((row) => row.startsWith("location:"))) text = repairLocation(text, facts)
  if (contradictions.some((row) => row.startsWith("inventory:"))) text = repairInventory(text, facts)
  if (contradictions.some((row) => row.startsWith("present:"))) text = repairPresence(text, present)
  if (contradictions.some((row) => row.startsWith("quest:"))) {
    text = text.replace(/\b(?:quest complete|objective complete|chapter complete)\b/gi, "the unfinished step still waits")
  }
  text = fitParagraphs(text)
  if (hasAsYouTick(text)) text = polishNarrationProse(text)
  return { narration: text.trim(), repaired: text.trim() !== original }
}
