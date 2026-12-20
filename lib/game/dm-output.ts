import { splitChoicesFromDmText, ensurePlayableChoices } from "@/lib/game/dm-choices"
import { parseDMResponse, type ParsedDMResponse } from "@/lib/game/response-parser"

export interface RecoveredDmOutput {
  narration: string
  choices: string[]
  parsed: ParsedDMResponse
  /** True when narration has no leftover mechanical brackets and choices are valid for the beat. */
  recovered: boolean
}

const FENCE = /^\s*```(?:markdown|md|text)?\s*([\s\S]*?)\s*```\s*$/i
const DANGLING = /\[\s*[A-Z][A-Z_ ]{2,}[^\]]*$/g
const LEFTOVER = /\[\s*[A-Z][A-Z_ ]{2,}/

function prepare(raw: unknown): string {
  const text = typeof raw === "string" ? raw : ""
  const sliced = text.slice(0, 20_000)
  const unfenced = sliced.match(FENCE)?.[1] ?? sliced
  return unfenced
    .replace(/&#91;/gi, "[")
    .replace(/&#93;/gi, "]")
    .replace(DANGLING, "")
    .trim()
}

export function recoverDmOutput(raw: unknown): RecoveredDmOutput {
  const prepared = prepare(raw)
  const split = splitChoicesFromDmText(prepared || "The scene holds.")
  const parsed = parseDMResponse(split.narration)
  const narration = parsed.narration.trim() || "The scene holds."
  const roll = Boolean(parsed.diceRollRequested)
  const choices =
    roll || (narration === "The scene holds." && split.choices.length === 0)
      ? []
      : ensurePlayableChoices(split.choices, { narration })
  const distinct = new Set(choices.map((choice) => choice.toLowerCase())).size === choices.length
  const recovered =
    !LEFTOVER.test(narration) &&
    (roll ? choices.length === 0 : distinct)
  return { narration, choices, parsed: { ...parsed, narration }, recovered }
}