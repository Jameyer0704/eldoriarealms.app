const CHOICE_BLOCK = /\[CHOICES\]\s*([\s\S]*)$/i
const CHOICE_SUFFIX = /\n?__choices__:(\[[\s\S]*\])$/

/** Parse [CHOICES] block from raw DM text (before persistence). */
export function splitChoicesFromDmText(text: string): { narration: string; choices: string[] } {
  const match = text.match(CHOICE_BLOCK)
  if (!match || match.index === undefined) {
    return { narration: text.trim(), choices: [] }
  }
  const narration = text.slice(0, match.index).trim()
  const parsed = parseChoiceLines(match[1])
  const choices = parsed.length > 0 ? ensureDistinctChoices(parsed) : parsed
  return { narration, choices }
}

export const CHOICE_LANE_FALLBACKS = [
  "Take the bold risk now",
  "Show what you feel",
  "Find the clever angle",
  "Hold, then strike",
] as const

function parseChoiceLines(block: string): string[] {
  return ensureDistinctChoices(
    block
      .split("\n")
      .map((line) => line.replace(/^\s*\d+[\.)]\s*/, "").replace(/^\s*[-•]\s*/, "").trim())
      .filter((line) => line.length > 0 && !line.startsWith("[")),
  )
}

export function ensureDistinctChoices(choices: string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of choices) {
    const c = raw.trim()
    if (!c) continue
    const key = c.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(c)
    if (out.length >= 4) break
  }
  if (out.length === 0) return [...CHOICE_LANE_FALLBACKS]
  let i = 0
  while (out.length < 3 && i < CHOICE_LANE_FALLBACKS.length) {
    const fb = CHOICE_LANE_FALLBACKS[i++]!
    if (!seen.has(fb.toLowerCase())) {
      seen.add(fb.toLowerCase())
      out.push(fb)
    }
  }
  return out.slice(0, 4)
}

/** Persist choices alongside narration without a schema migration. */
export function encodeNarrationMessage(narration: string, choices: string[]): string {
  if (!choices.length) return narration
  return `${narration}\n__choices__:${JSON.stringify(choices)}`
}

export function decodeNarrationMessage(message: string): { narration: string; choices: string[] } {
  const match = message.match(CHOICE_SUFFIX)
  if (!match || match.index === undefined) {
    return { narration: message, choices: [] }
  }
  try {
    const choices = JSON.parse(match[1]) as string[]
    return {
      narration: message.slice(0, match.index).trim(),
      choices: Array.isArray(choices) ? choices.filter((c) => typeof c === "string").slice(0, 4) : [],
    }
  } catch {
    return { narration: message, choices: [] }
  }
}