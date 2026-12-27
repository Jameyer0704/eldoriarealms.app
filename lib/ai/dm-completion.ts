import { parseRollRequest } from "@/lib/game/roll-request"

/** DM returned 200/stream end but no playable narration. */
export const DM_EMPTY_COMPLETION = "DM_EMPTY_COMPLETION"

export function isBlankDmCompletion(text: string | null | undefined): boolean {
  return !text || text.trim().length === 0
}

export function assertDmCompletion(text: string): string {
  if (isBlankDmCompletion(text)) {
    throw new Error(DM_EMPTY_COMPLETION)
  }
  return text
}

const ENDS_COMPLETE = /(?:[.!?…](?:["'”)\]]\s*)?|["'”)\]]\s*)$/
const DANGLING_TAIL =
  /\b(the|a|an|his|her|their|and|where|with|he|she|you|to|in|on|at|his|the)$/i

function looksUnfinishedBeat(text: string): boolean {
  const trimmed = text.trim()
  if (!trimmed) return true
  if (/\[\s*[A-Z][A-Z_ ][^\]]*$/i.test(trimmed)) return true
  if (ENDS_COMPLETE.test(trimmed)) return false
  if (/["']\s*$/.test(trimmed)) return false

  const tail = trimmed.slice(-1)
  if (tail === "," || tail === "—" || tail === "-") return true

  const lastWord = (trimmed.split(/\s+/).pop() ?? "").replace(/[^\w']/g, "")
  if (lastWord && DANGLING_TAIL.test(lastWord)) return true
  if (lastWord.length > 0 && lastWord.length <= 2) return true

  if (trimmed.length >= 48 && /[a-zA-Z]\s*$/.test(trimmed)) return false

  return !ENDS_COMPLETE.test(trimmed)
}

/** Narration before a finished [CHOICES] marker. Choice lines are not prose cuts. */
function narrationBeforeChoices(trimmed: string): string | null {
  const match = trimmed.match(/\[CHOICES\]/i)
  if (!match || match.index === undefined) return null
  return trimmed.slice(0, match.index).trim()
}

/**
 * True when model output likely stopped before a playable beat finished
 * (token limit, proxy drop, or mid-clause cut). Roll-only lines count as complete.
 * A finished [CHOICES] beat is playable even when the last action ends on a short word.
 */
export function isTruncatedDmCompletion(
  text: string,
  finishReason?: string | null,
): boolean {
  const trimmed = text.trim()
  if (!trimmed) return true

  const lines = trimmed.split("\n")
  const lastLine = (lines[lines.length - 1] ?? "").trim()
  if (/^🎲\s*ROLL:/i.test(lastLine)) return false
  if (parseRollRequest(lastLine) || parseRollRequest(trimmed)) return false

  const beforeChoices = narrationBeforeChoices(trimmed)
  if (beforeChoices !== null) {
    if (finishReason === "length" && looksUnfinishedBeat(beforeChoices)) return true
    return looksUnfinishedBeat(beforeChoices)
  }

  if (finishReason === "length") return true
  return looksUnfinishedBeat(trimmed)
}
