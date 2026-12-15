import { quoteShareState } from "@/lib/game/quote-share"

const CHOICE_BLOCK = /\[CHOICES\]\s*([\s\S]*)$/i
const STAKE_PREFIX = /^\s*(risk|heart|wit)\s*:\s*(.*)$/i

export type ChoiceStake = "risk" | "heart" | "wit"

export function parseStakedChoice(
  line: string,
  index: number,
): { text: string; stake: ChoiceStake } {
  const match = line.match(STAKE_PREFIX)
  if (match) {
    const stake = match[1]!.toLowerCase() as ChoiceStake
    return { text: match[2]!.trim(), stake }
  }
  const stakeByIndex: ChoiceStake[] = ["risk", "heart", "wit"]
  const stake = stakeByIndex[index] ?? "risk"
  return { text: line.trim(), stake }
}

export function bondWord(affection: number): "Strangers" | "Warm" | "Close" | "Devoted" {
  if (affection >= 6) return "Devoted"
  if (affection >= 4) return "Close"
  if (affection >= 2) return "Warm"
  return "Strangers"
}

type BondSubject = { name: string; affection: number; recruited?: boolean; primary?: boolean }

/** One quiet bond, or nothing. Recruited or primary companions win; otherwise an NPC at affection 2+. */
export function visibleBondLine(
  memory: { companions?: BondSubject[]; npcs?: BondSubject[] } | null | undefined,
): string | null {
  const named = (rows: BondSubject[] | undefined) =>
    (rows ?? []).filter((row) => row.name.trim().length > 0)
  const companions = named(memory?.companions).filter((row) => row.recruited || row.primary)
  const pool =
    companions.length > 0
      ? companions
      : named(memory?.npcs).filter((row) => row.affection >= 2)
  if (pool.length === 0) return null
  const best = pool.reduce((top, row) => (row.affection > top.affection ? row : top))
  return `${best.name.trim()} · ${bondWord(best.affection)}`
}

export function publicReturnLine(
  text: string | null | undefined,
  contentMode: "standard" | "mature",
): string | null {
  if (contentMode === "mature") return null
  const trimmed = text?.trim()
  if (!trimmed) return null
  let candidate = trimmed
  if (candidate.length > 120) {
    const cut = candidate.slice(0, 120)
    const lastSpace = cut.lastIndexOf(" ")
    candidate = lastSpace > 40 ? cut.slice(0, lastSpace) : cut
  }
  if (quoteShareState({ contentMode: "standard", excerpt: candidate }) === "private") return null
  return candidate
}

export function stakeDisplayLabel(stake: ChoiceStake): string {
  return stake === "risk" ? "Risk" : stake === "heart" ? "Heart" : "Wit"
}
const CHOICE_SUFFIX = /\n?__choices__:(\[[\s\S]*\])$/

/** Parse [CHOICES] block from raw DM text (before persistence). */
export function splitChoicesFromDmText(text: string): { narration: string; choices: string[] } {
  const match = text.match(CHOICE_BLOCK)
  if (!match || match.index === undefined) {
    return trailingChoices(text)
  }
  const narration = text.slice(0, match.index).trim()
  const parsed = parseChoiceLines(match[1]
    .replace(/\*\*/g, "")
    .replace(/\s+(?=[123][.)]\s+)/g, "\n")
    .replace(/([^\s.)•-])[ \t]+(?=(?:risk|heart|wit):\s+)/gi, "$1\n"))
  const choices = parsed.length > 0 ? ensureDistinctChoices(parsed) : parsed
  return { narration, choices }
}

// Accept a closing action list, never an inventory or a list in the
// middle of a scene. Parse plain strings only, including old saved replies.
function trailingChoices(text: string) {
  const original = { narration: text.trim(), choices: [] as string[] }
  const source = text.trim().replace(/[ \t]+(?=[123][.)]\s+[^\n]*$)/g, "\n")
  const rows = Array.from(source.matchAll(/[^\r\n]+/g)).filter(row => row[0].trim())
  const lines = rows.map(row => row[0].trim())
  if (lines.length < 4) return original
  const options = lines.slice(-3).map((line, index) => {
    const clean = line.replace(/\*\*|__/g, "")
    const prefix = clean.match(/^(?:([1-3])[.)]|[-•*])\s+(.+)$/)
    if (prefix?.[1] && Number(prefix[1]) !== index + 1) return ""
    return prefix?.[2] ?? (STAKE_PREFIX.test(clean) ? clean : "")
  })
  if (options.some(option => !option || option.length > 240 || /[<>\[\]]/.test(option))) return original
  const heading = /^(?:what (?:do|will|would) you (?:do|say)(?: next)?\??|(?:your |suggested )?(?:choices|options|actions)|choose (?:one|your next move))[:?]?$/i
  const labeled = heading.test(lines.at(-4)!.replace(/[*_#]/g, "").trim())
  const action = /^(?:risk:|heart:|wit:|i |ask |take |tell |go |try |follow |look |inspect |approach |wait\b|watch |offer |return |call |search |examine |draw |speak |reach |help |talk |open |leave\b|walk |accept |refuse |step |run |use |listen\b|read |stay |move |keep |attack |cast |kiss |touch |invite |turn |find |investigate |check |demand |press |slip |send |show |hold )/i
  if (!labeled && !options.every(line => action.test(line))) return original
  const narration = source.slice(0, rows.at(labeled ? -4 : -3)!.index).trim()
  return narration ? { narration, choices: ensureDistinctChoices(options) } : original
}

export function playableNarration(message: string) {
  const saved = decodeNarrationMessage(message)
  const cleaned = splitChoicesFromDmText(saved.narration)
  return {
    narration: cleaned.narration,
    choices: cleaned.choices.length ? cleaned.choices : saved.choices.slice(0, 3),
  }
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
    if (out.length >= 3) break
  }
  if (out.length === 0) return [...CHOICE_LANE_FALLBACKS].slice(0, 3)
  let i = 0
  while (out.length < 3 && i < CHOICE_LANE_FALLBACKS.length) {
    const fb = CHOICE_LANE_FALLBACKS[i++]!
    if (!seen.has(fb.toLowerCase())) {
      seen.add(fb.toLowerCase())
      out.push(fb)
    }
  }
  return out.slice(0, 3)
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
