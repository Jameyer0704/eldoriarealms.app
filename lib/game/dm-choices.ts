import { FICTION_SKIP_NARRATION } from "@/lib/ai/fiction-limits"
import { quoteShareState } from "@/lib/game/quote-share"
import { parseRollRequest } from "@/lib/game/roll-request"
import { PLAYABLE_FALLBACK_PHRASES, expandQuickAction } from "@/lib/game/quick-actions"
import { stripStrayPronounTokens } from "@/lib/game/story-text/parse-beat"

const CHOICE_BLOCK = /\[CHOICES\]\s*([\s\S]*)$/i
const STAKE_PREFIX = /^\s*(risk|heart|wit)\s*:\s*(.*)$/i

export type ChoiceStake = "risk" | "heart" | "wit"

export function parseStakedChoice(
  line: string,
  _index: number,
): { text: string; stake: ChoiceStake | null } {
  const match = line.match(STAKE_PREFIX)
  if (match) {
    const stake = match[1]!.toLowerCase() as ChoiceStake
    return { text: match[2]!.trim(), stake }
  }
  return { text: line.trim(), stake: null }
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
const INLINE_YOU_COULD =
  /^([\s\S]*?)\bYou could(?:\s*…|\s*\.\.\.)?\s*[—–\-:,]\s*([\s\S]+)$/i

function cleanInlineChoicePart(part: string): string {
  return part
    .replace(/\*\*|__/g, "")
    .replace(/^["'“”]+|["'“”]+$/g, "")
    .replace(/[.!?…]+$/g, "")
    .trim()
}

/** Trailing "You could …" sentences the model left as prose instead of choices. */
export function parseYouCouldSentences(text: string): { narration: string; choices: string[] } | null {
  const trimmed = text.trim().replace(/\*+/g, "")
  const sentences = trimmed.split(/(?<=[.!?])\s+/).map((part) => part.trim()).filter(Boolean)
  const choices: string[] = []
  while (sentences.length > 0 && /^you could\b/i.test(sentences[sentences.length - 1] ?? "")) {
    const sentence = sentences.pop() ?? ""
    const choice = sentence.replace(/^you could\s+/i, "").replace(/[.!?]+$/g, "").trim()
    if (!choice || choice.length > 240) return null
    choices.unshift(choice)
  }
  if (choices.length < 2 || choices.length > 4 || sentences.length === 0) return null
  return { narration: sentences.join(" "), choices: ensureDistinctChoices(choices) }
}

/** Romantasy-style inline hints: "You could — a — b — c" */
export function parseInlineYouCouldChoices(text: string): { narration: string; choices: string[] } | null {
  const trimmed = text.trim()
  const match = trimmed.match(INLINE_YOU_COULD)
  if (!match || match.index === undefined) return null
  const narration = match[1]!.trim()
  const tail = match[2]!.trim()
  const parts = tail
    .split(/\s+[—–-]\s+/)
    .map(cleanInlineChoicePart)
    .filter((part) => part.length > 0)
  if (parts.length < 2 || parts.length > 4) return null
  if (parts.some((part) => part.length > 240 || /[<>\[\]]/.test(part))) return null
  const choices = ensureDistinctChoices(parts)
  return choices.length >= 2 ? { narration, choices } : null
}

/** Remove inline choice hints from narration when chips already exist. */
export function stripInlineChoiceProse(narration: string, hasChoices: boolean): string {
  if (!hasChoices) return narration
  const inline = parseInlineYouCouldChoices(narration) ?? parseYouCouldSentences(narration)
  if (inline) return inline.narration
  return narration.replace(/\bYou could(?:\s*…|\s*\.\.\.)?\s*[—–\-:,][\s\S]*$/i, "").trim()
}

/** Parse [CHOICES] block from raw DM text (before persistence). */
export function splitChoicesFromDmText(text: string): { narration: string; choices: string[] } {
  const match = text.match(CHOICE_BLOCK)
  if (!match || match.index === undefined) {
    const trailing = trailingChoices(text)
    if (trailing.choices.length > 0) return trailing
    const inline = parseInlineYouCouldChoices(text) ?? parseYouCouldSentences(text)
    return inline ?? trailing
  }
  const narration = text.slice(0, match.index).trim()
  const parsed = parseChoiceLines(match[1]
    .replace(/\*\*/g, "")
    .replace(/\s+(?=[123][.)]\s+)/g, "\n")
    .replace(/([^\s.)•-])[ \t]+(?=(?:risk|heart|wit):\s+)/gi, "$1\n"))
  const choices = parsed.length > 0 ? ensureDistinctChoices(parsed) : parsed
  if (choices.length > 0) return { narration, choices }
  const inline = parseInlineYouCouldChoices(narration) ?? parseYouCouldSentences(narration)
  return inline ?? { narration, choices }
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

function looksLikeClosedItemList(narration: string): boolean {
  const lines = narration
    .trim()
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (lines.length < 3) return false
  const items = lines.filter((line) => /^(?:\d+[.)]|[-•*])\s+\S/.test(line))
  return items.length >= 2 && items.length >= lines.length - 1
}

function expandPlayableChoice(choice: string): string {
  const parsed = parseStakedChoice(choice, 0)
  const expanded = expandQuickAction(parsed.text)
  return parsed.stake ? `${parsed.stake}: ${expanded}` : expanded
}

export function playableNarration(message: string) {
  const saved = decodeNarrationMessage(message)
  const cleaned = splitChoicesFromDmText(saved.narration)
  const stored = withoutPronounTalk(ensureDistinctChoices(saved.choices))
  const parsed = withoutPronounTalk(cleaned.choices.length ? cleaned.choices : stored)
  const narration = stripStrayPronounTokens(stripInlineChoiceProse(cleaned.narration, parsed.length > 0))
  if (parseRollRequest(narration) || parseRollRequest(saved.narration)) {
    return { narration, choices: [] as string[] }
  }
  if (
    narration === FICTION_SKIP_NARRATION ||
    narration === "The scene fades to black. What do you do next?"
  ) {
    return { narration, choices: [] as string[] }
  }
  if (parsed.length > 0 || looksLikeClosedItemList(narration)) {
    return { narration, choices: parsed.map(expandPlayableChoice) }
  }
  return {
    narration,
    choices: ensurePlayableChoices([], { narration }),
  }
}

// Old saves may contain generated padding. Hide it without modifying stored messages.
const legacyPadding = new Set([
  "Take the bold risk now",
  "Show what you feel",
  "Find the clever angle",
  "Hold, then strike",
].map(line => line.toLowerCase()))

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
    const key = c.replace(STAKE_PREFIX, "$2").trim().toLowerCase().replace(/[.!?]+$/, "")
    if (!key || legacyPadding.has(key) || seen.has(key)) continue
    seen.add(key)
    out.push(c)
    if (out.length >= 4) break
  }
  return out
}

const PLAYABLE_FALLBACKS = PLAYABLE_FALLBACK_PHRASES

const PRONOUN_NAMES = new Set([
  "she",
  "he",
  "they",
  "it",
  "her",
  "him",
  "them",
  "you",
  "i",
  "we",
  "someone",
  "anyone",
])

function isPronounName(name: string): boolean {
  return PRONOUN_NAMES.has(name.trim().toLowerCase())
}

function sceneNpcHint(narration: string): string | null {
  const matches = narration.matchAll(
    /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+(?:says|asks|whispers|calls|warns|nods|watches|stands|waits|closes)/g,
  )
  for (const match of matches) {
    const name = match[1]?.trim()
    if (name && !isPronounName(name)) return name
  }
  return null
}

function withoutPronounTalk(choices: string[]): string[] {
  return choices.filter((choice) => !/^talk to (she|he|they|her|him|them|it)\b/i.test(choice.trim()))
}

/** Ensure 2–4 actionable chips for non-roll beats (UI + persistence). */
export function ensurePlayableChoices(
  choices: string[],
  opts?: { narration?: string; rollPending?: boolean },
): string[] {
  if (opts?.rollPending) return []
  const out = withoutPronounTalk(ensureDistinctChoices(choices)).map((choice) => expandPlayableChoice(choice))
  if (out.length >= 2) return out.slice(0, 4)

  const seen = new Set(out.map((c) => c.toLowerCase()))
  const npc = opts?.narration ? sceneNpcHint(opts.narration) : null
  if (npc) {
    const line = expandQuickAction(`Talk to ${npc}`)
    if (!seen.has(line.toLowerCase())) {
      seen.add(line.toLowerCase())
      out.push(line)
    }
  }

  for (const fb of PLAYABLE_FALLBACKS) {
    if (out.length >= 4) break
    const key = fb.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(fb)
    if (out.length >= 2 && out.length >= 4) break
  }
  while (out.length < 2) {
    const fb = PLAYABLE_FALLBACKS[out.length % PLAYABLE_FALLBACKS.length]!
    if (!seen.has(fb.toLowerCase())) out.push(fb)
    else break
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
