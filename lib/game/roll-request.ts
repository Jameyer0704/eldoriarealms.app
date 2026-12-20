/**
 * Tolerant parser for DM roll-request lines.
 *
 * Canonical form:   🎲 ROLL: d20+5 for Attack Roll (DC 12)
 * Also handled:
 *   - Leading count:   1d20+3 for a Stealth Check (DC 15)
 *   - No modifier:     d20 for Initiative
 *   - No emoji:        ROLL: 2d6 for damage
 *   - Negative mod:    d20-1 for Sleight of Hand
 *   - Bare DC:         🎲 ROLL: d20+2 for Perception DC 15
 *   - Optional markdown around ROLL
 *   - Optional "for":  🎲 ROLL: d20+2 Stealth (DC 14)
 *   - Skill check:     Roll a Stealth check (DC 14)
 */

export interface RollRequest {
  /** Normalised dice string, e.g. "d20" or "2d6" */
  dice: string
  /** Number of sides on one die (e.g. 20) */
  sides: number
  /** Number of dice (default 1) */
  count: number
  /** Numeric modifier, 0 when absent */
  modifier: number
  /** Trimmed purpose description, never contains the trailing "(DC …)" fragment */
  purpose: string
  /** Difficulty Class, undefined when not specified */
  dc?: number
  advantage?: boolean
  disadvantage?: boolean
}

/**
 * Parse a single DM-narration string and return a RollRequest when a roll
 * request is present, or null when one is not found.
 *
 * The regex is intentionally lenient:
 *   - Optional 🎲 emoji and surrounding whitespace
 *   - ROLL: keyword (case-insensitive)
 *   - Optional leading count before "d" (e.g. "1d20" or "d20")
 *   - Die sides
 *   - Optional +/- modifier (signed integer)
 *   - Optional "for" keyword with surrounding whitespace
 *   - Purpose text (greedy, trimmed later)
 *   - Optional DC in either form: "(DC 15)" or bare "DC 15" at end of purpose
 *   - "Roll a <skill> check" as a d20 request
 */
export function parseRollRequest(text: string): RollRequest | null {
  // Primary regex: captures dice expression, optional modifier, and purpose.
  // DC is handled in a second pass over the purpose string.
  // NOTE: 🎲 is a surrogate pair, so it MUST be grouped — a bare `🎲?` would only
  // make the low surrogate optional and leave the high surrogate required, breaking
  // every roll line that omits the emoji.
  const source = text.replace(/\*+/g, "")
  const ROLL_RE =
    /(?:🎲)?\s*ROLL:\s*(\d*)d(\d+)\s*([+-]\s*\d+)?\s+(?:for\s+)?(.+)/i

  const m = source.match(ROLL_RE)
  if (!m) return parseSkillCheckRequest(source)

  const rawCount = m[1]
  const rawSides = m[2]
  const rawMod = m[3]
  let rawPurpose = m[4].trim()

  const count = rawCount ? parseInt(rawCount, 10) : 1
  const sides = parseInt(rawSides, 10)
  // Remove spaces within modifier string before parsing (e.g. "+ 5" → "+5")
  const modifier = rawMod ? parseInt(rawMod.replace(/\s+/g, ""), 10) : 0

  // Dice string normalised: omit count when it is 1, e.g. "d20"; keep for
  // multi-die rolls like "2d6".
  const dice = count === 1 ? `d${sides}` : `${count}d${sides}`

  // Extract DC from purpose — two forms:
  //   1. Trailing "(DC 15)" or "(DC: 15)"
  //   2. Trailing "DC 15" without parens (at end of string)
  let dc: number | undefined

  // Form 1: parenthesised DC — strip from purpose
  const parenDcMatch = rawPurpose.match(/\(\s*DC:?\s*(\d+)\s*\)\s*$/i)
  if (parenDcMatch) {
    dc = parseInt(parenDcMatch[1], 10)
    rawPurpose = rawPurpose.slice(0, rawPurpose.lastIndexOf(parenDcMatch[0])).trim()
  } else {
    // Form 2: bare "DC 15" at end of purpose
    const bareDcMatch = rawPurpose.match(/\bDC:?\s*(\d+)\s*$/i)
    if (bareDcMatch) {
      dc = parseInt(bareDcMatch[1], 10)
      rawPurpose = rawPurpose.slice(0, rawPurpose.lastIndexOf(bareDcMatch[0])).trim()
    }
  }

  let purpose = rawPurpose
  let advantage: boolean | undefined
  let disadvantage: boolean | undefined

  const advRe = /\s*(?:\(advantage\)|with advantage)\s*$/i
  const disRe = /\s*(?:\(disadvantage\)|with disadvantage)\s*$/i
  if (advRe.test(purpose)) {
    advantage = true
    purpose = purpose.replace(advRe, "").trim()
  }
  if (disRe.test(purpose)) {
    disadvantage = true
    purpose = purpose.replace(disRe, "").trim()
  }
  if (/advantage/i.test(purpose) && /disadvantage/i.test(purpose)) {
    advantage = true
    disadvantage = true
  }

  return { dice, sides, count, modifier, purpose, dc, advantage, disadvantage }
}

function parseSkillCheckRequest(text: string): RollRequest | null {
  const match = text.match(
    /\broll\s+(?:a|an)\s+(.+?)\s+check\b(?:[^\n]*?\(\s*DC:?\s*(\d+)\s*\))?/i,
  )
  if (!match) return null
  const purpose = match[1]!.trim()
  if (!purpose || purpose.length > 80) return null
  const dc = match[2] ? parseInt(match[2], 10) : undefined
  return {
    dice: "d20",
    sides: 20,
    count: 1,
    modifier: 0,
    purpose,
    dc,
  }
}
