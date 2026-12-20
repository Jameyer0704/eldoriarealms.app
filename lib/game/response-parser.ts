/** Parser for DM responses to extract game state changes */

import { parseCanonTags, stripCanonTags, type ParseCanonTagsResult } from "@/lib/game/canon"
import { parseBondTags, stripBondTags } from "@/lib/game/bonds/parse-bond-tags"
import { stripMoveTags } from "@/lib/game/location-presence"
import type { ParsedBondTag } from "@/lib/game/bonds/types"
import { parseRollRequest } from "@/lib/game/roll-request"

export interface ParsedDMResponse {
  narration: string
  itemsGained: Array<{ name: string; type: string; value: number }>
  goldGained: number
  goldLost: number
  xpGained: number
  damageTaken: number
  healed: number
  newLocation?: string
  diceRollRequested?: { expression: string; purpose: string; dc?: number }
  // New mechanical tags (Task C)
  shortRest: boolean
  longRest: boolean
  spellCastLevel?: number
  conditionsAdded: string[]
  conditionsRemoved: string[]
  /** count 2 = natural 20/1 double-count form: [DEATH_SAVE: success:2] */
  deathSave?: { result: "success" | "failure"; count: 1 | 2 }
  /**
   * Bracket sequences that look like mechanical tags but matched no known
   * pattern (case/format drift from the model). Callers should log these —
   * a silent parser miss desyncs game state.
   */
  unparsedTags: string[]
  bondEvents: ParsedBondTag[]
  canonTags: ParseCanonTagsResult
}

// All tag regexes are case-insensitive and whitespace-tolerant: the model
// occasionally emits "[xp_gained: 50]" or "[ DAMAGE : 3 ]" and a silent miss
// desyncs state.
const TAGS = {
  ITEM_GAINED: /\[\s*ITEM_GAINED\s*:\s*([^,\]]+),\s*type\s*:\s*([^,\]]+),\s*value\s*:\s*(\d+)\s*\]/gi,
  GOLD_GAINED: /\[\s*GOLD_GAINED\s*:\s*(\d+)\s*\]/gi,
  GOLD_LOST: /\[\s*GOLD_LOST\s*:\s*(\d+)\s*\]/gi,
  XP_GAINED: /\[\s*XP_GAINED\s*:\s*(\d+)\s*\]/gi,
  DAMAGE: /\[\s*DAMAGE\s*:\s*(\d+)\s*\]/gi,
  HEAL: /\[\s*HEAL\s*:\s*(\d+)\s*\]/gi,
  LOCATION: /\[\s*LOCATION\s*:\s*([^\]]+)\]/gi,
  // New tags
  SHORT_REST: /\[\s*SHORT_REST\s*\]/gi,
  LONG_REST: /\[\s*LONG_REST\s*\]/gi,
  SPELL_CAST: /\[\s*SPELL_CAST\s*:\s*(\d+)\s*\]/gi,
  CONDITION_ADD: /\[\s*CONDITION_ADD\s*:\s*([^\]]+)\]/gi,
  CONDITION_REMOVE: /\[\s*CONDITION_REMOVE\s*:\s*([^\]]+)\]/gi,
  DEATH_SAVE: /\[\s*DEATH_SAVE\s*:\s*(success|failure)(?:\s*:\s*([12]))?\s*\]/gi,
}

export function parseDMResponse(response: string): ParsedDMResponse {
  const text = typeof response === "string" ? response.slice(0, 20_000) : ""
  for (const re of Object.values(TAGS)) re.lastIndex = 0

  const parsed: ParsedDMResponse = {
    narration: text,
    itemsGained: [],
    goldGained: 0,
    goldLost: 0,
    xpGained: 0,
    damageTaken: 0,
    healed: 0,
    shortRest: false,
    longRest: false,
    conditionsAdded: [],
    conditionsRemoved: [],
    unparsedTags: [],
    bondEvents: [],
    canonTags: parseCanonTags(text),
  }

  parsed.bondEvents = parseBondTags(text)

  // Parse item gains
  let match
  while ((match = TAGS.ITEM_GAINED.exec(text)) !== null) {
    parsed.itemsGained.push({
      name: match[1].trim(),
      type: match[2].trim(),
      value: parseInt(match[3], 10),
    })
  }

  // Parse gold
  while ((match = TAGS.GOLD_GAINED.exec(text)) !== null) {
    parsed.goldGained += parseInt(match[1], 10)
  }
  while ((match = TAGS.GOLD_LOST.exec(text)) !== null) {
    parsed.goldLost += parseInt(match[1], 10)
  }

  // Parse XP
  while ((match = TAGS.XP_GAINED.exec(text)) !== null) {
    parsed.xpGained += parseInt(match[1], 10)
  }

  // Parse damage/healing
  while ((match = TAGS.DAMAGE.exec(text)) !== null) {
    parsed.damageTaken += parseInt(match[1], 10)
  }
  while ((match = TAGS.HEAL.exec(text)) !== null) {
    parsed.healed += parseInt(match[1], 10)
  }

  // Parse location change
  while ((match = TAGS.LOCATION.exec(text)) !== null) {
    parsed.newLocation = match[1].trim()
  }

  // Parse rest tags
  if (TAGS.SHORT_REST.test(text)) {
    parsed.shortRest = true
  }
  TAGS.SHORT_REST.lastIndex = 0 // reset after .test()
  if (TAGS.LONG_REST.test(text)) {
    parsed.longRest = true
  }
  TAGS.LONG_REST.lastIndex = 0

  // Parse spell cast level (take the highest level cast if multiple)
  while ((match = TAGS.SPELL_CAST.exec(text)) !== null) {
    const level = parseInt(match[1], 10)
    if (parsed.spellCastLevel === undefined || level > parsed.spellCastLevel) {
      parsed.spellCastLevel = level
    }
  }

  // Parse condition add/remove
  while ((match = TAGS.CONDITION_ADD.exec(text)) !== null) {
    const cond = match[1].trim()
    if (cond) parsed.conditionsAdded.push(cond)
  }
  while ((match = TAGS.CONDITION_REMOVE.exec(text)) !== null) {
    const cond = match[1].trim()
    if (cond) parsed.conditionsRemoved.push(cond)
  }

  // Parse death save (optional :2 suffix = nat 20/1 double count)
  const deathMatch = TAGS.DEATH_SAVE.exec(text)
  if (deathMatch) {
    parsed.deathSave = {
      result: deathMatch[1].toLowerCase() as "success" | "failure",
      count: deathMatch[2] === "2" ? 2 : 1,
    }
  }
  TAGS.DEATH_SAVE.lastIndex = 0

  // Check for dice roll request — delegate to the single canonical parser
  const rollReq = parseRollRequest(text)
  if (rollReq) {
    parsed.diceRollRequested = {
      expression: rollReq.dice,
      purpose: rollReq.purpose,
      dc: rollReq.dc,
    }
  }

  // Remove ALL tags from narration (case/whitespace tolerant, matching TAGS)
  let cleanNarration = stripCanonTags(stripMoveTags(stripBondTags(text)))
  cleanNarration = cleanNarration
    .replace(/\[\s*ITEM_GAINED\s*:[^\]]+\]/gi, "")
    .replace(/\[\s*GOLD_GAINED\s*:[^\]]+\]/gi, "")
    .replace(/\[\s*GOLD_LOST\s*:[^\]]+\]/gi, "")
    .replace(/\[\s*XP_GAINED\s*:[^\]]+\]/gi, "")
    .replace(/\[\s*DAMAGE\s*:[^\]]+\]/gi, "")
    .replace(/\[\s*HEAL\s*:[^\]]+\]/gi, "")
    .replace(/\[\s*LOCATION\s*:[^\]]+\]/gi, "")
    .replace(/\[\s*SHORT_REST\s*\]/gi, "")
    .replace(/\[\s*LONG_REST\s*\]/gi, "")
    .replace(/\[\s*SPELL_CAST\s*:[^\]]+\]/gi, "")
    .replace(/\[\s*CONDITION_ADD\s*:[^\]]+\]/gi, "")
    .replace(/\[\s*CONDITION_REMOVE\s*:[^\]]+\]/gi, "")
    .replace(/\[\s*DEATH_SAVE\s*:[^\]]+\]/gi, "")
    .replace(/\[\s*BOND\s*:[^\]]+\]/gi, "")
  cleanNarration = stripCanonTags(cleanNarration).trim()

  // Anything that still looks like a mechanical tag was NOT understood —
  // surface it so the caller can log the parser miss instead of failing silently.
  const suspectedTag = /\[\s*(?!CHOICES\b)[A-Z][A-Z_ ]{2,}\s*(?::[^\]]*)?\]/gi
  let suspect
  while ((suspect = suspectedTag.exec(cleanNarration)) !== null) {
    parsed.unparsedTags.push(suspect[0])
  }

  parsed.narration = cleanNarration
  for (const tag of parsed.unparsedTags) {
    parsed.narration = parsed.narration.split(tag).join("")
  }
  parsed.narration = parsed.narration.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim()

  return parsed
}

