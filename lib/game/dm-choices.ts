const CHOICE_BLOCK = /\[CHOICES\]\s*([\s\S]*)$/i
const CHOICE_SUFFIX = /\n?__choices__:(\[[\s\S]*\])$/

/** Parse [CHOICES] block from raw DM text (before persistence). */
export function splitChoicesFromDmText(text: string): { narration: string; choices: string[] } {
  const match = text.match(CHOICE_BLOCK)
  if (!match || match.index === undefined) {
    return { narration: text.trim(), choices: [] }
  }
  const narration = text.slice(0, match.index).trim()
  const choices = parseChoiceLines(match[1])
  return { narration, choices }
}

function parseChoiceLines(block: string): string[] {
  return block
    .split("\n")
    .map((line) => line.replace(/^\s*\d+[\.)]\s*/, "").replace(/^\s*[-•]\s*/, "").trim())
    .filter((line) => line.length > 0 && !line.startsWith("["))
    .slice(0, 4)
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