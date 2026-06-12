/** Parser for DM responses to extract game state changes */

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
}

const TAGS = {
  ITEM_GAINED: /\[ITEM_GAINED:\s*([^,]+),\s*type:([^,]+),\s*value:(\d+)\]/g,
  GOLD_GAINED: /\[GOLD_GAINED:\s*(\d+)\]/g,
  GOLD_LOST: /\[GOLD_LOST:\s*(\d+)\]/g,
  XP_GAINED: /\[XP_GAINED:\s*(\d+)\]/g,
  DAMAGE: /\[DAMAGE:\s*(\d+)\]/g,
  HEAL: /\[HEAL:\s*(\d+)\]/g,
  LOCATION: /\[LOCATION:\s*([^\]]+)\]/g,
  // New tags
  SHORT_REST: /\[SHORT_REST\]/g,
  LONG_REST: /\[LONG_REST\]/g,
  SPELL_CAST: /\[SPELL_CAST:\s*(\d+)\]/g,
  CONDITION_ADD: /\[CONDITION_ADD:\s*([^\]]+)\]/g,
  CONDITION_REMOVE: /\[CONDITION_REMOVE:\s*([^\]]+)\]/g,
  DEATH_SAVE: /\[DEATH_SAVE:\s*(success|failure)(?:\s*:\s*([12]))?\]/gi,
}

export function parseDMResponse(response: string): ParsedDMResponse {
  const parsed: ParsedDMResponse = {
    narration: response,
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
  }

  // Parse item gains
  let match
  while ((match = TAGS.ITEM_GAINED.exec(response)) !== null) {
    parsed.itemsGained.push({
      name: match[1].trim(),
      type: match[2].trim(),
      value: parseInt(match[3], 10),
    })
  }

  // Parse gold
  while ((match = TAGS.GOLD_GAINED.exec(response)) !== null) {
    parsed.goldGained += parseInt(match[1], 10)
  }
  while ((match = TAGS.GOLD_LOST.exec(response)) !== null) {
    parsed.goldLost += parseInt(match[1], 10)
  }

  // Parse XP
  while ((match = TAGS.XP_GAINED.exec(response)) !== null) {
    parsed.xpGained += parseInt(match[1], 10)
  }

  // Parse damage/healing
  while ((match = TAGS.DAMAGE.exec(response)) !== null) {
    parsed.damageTaken += parseInt(match[1], 10)
  }
  while ((match = TAGS.HEAL.exec(response)) !== null) {
    parsed.healed += parseInt(match[1], 10)
  }

  // Parse location change
  while ((match = TAGS.LOCATION.exec(response)) !== null) {
    parsed.newLocation = match[1].trim()
  }

  // Parse rest tags
  if (TAGS.SHORT_REST.test(response)) {
    parsed.shortRest = true
  }
  TAGS.SHORT_REST.lastIndex = 0 // reset after .test()
  if (TAGS.LONG_REST.test(response)) {
    parsed.longRest = true
  }
  TAGS.LONG_REST.lastIndex = 0

  // Parse spell cast level (take the highest level cast if multiple)
  while ((match = TAGS.SPELL_CAST.exec(response)) !== null) {
    const level = parseInt(match[1], 10)
    if (parsed.spellCastLevel === undefined || level > parsed.spellCastLevel) {
      parsed.spellCastLevel = level
    }
  }

  // Parse condition add/remove
  while ((match = TAGS.CONDITION_ADD.exec(response)) !== null) {
    const cond = match[1].trim()
    if (cond) parsed.conditionsAdded.push(cond)
  }
  while ((match = TAGS.CONDITION_REMOVE.exec(response)) !== null) {
    const cond = match[1].trim()
    if (cond) parsed.conditionsRemoved.push(cond)
  }

  // Parse death save (optional :2 suffix = nat 20/1 double count)
  const deathMatch = TAGS.DEATH_SAVE.exec(response)
  if (deathMatch) {
    parsed.deathSave = {
      result: deathMatch[1].toLowerCase() as "success" | "failure",
      count: deathMatch[2] === "2" ? 2 : 1,
    }
  }
  TAGS.DEATH_SAVE.lastIndex = 0

  // Check for dice roll request — delegate to the single canonical parser
  const rollReq = parseRollRequest(response)
  if (rollReq) {
    parsed.diceRollRequested = {
      expression: rollReq.dice,
      purpose: rollReq.purpose,
      dc: rollReq.dc,
    }
  }

  // Remove ALL tags from narration (including new ones)
  const cleanNarration = response
    .replace(/\[ITEM_GAINED:[^\]]+\]/g, "")
    .replace(/\[GOLD_GAINED:[^\]]+\]/g, "")
    .replace(/\[GOLD_LOST:[^\]]+\]/g, "")
    .replace(/\[XP_GAINED:[^\]]+\]/g, "")
    .replace(/\[DAMAGE:[^\]]+\]/g, "")
    .replace(/\[HEAL:[^\]]+\]/g, "")
    .replace(/\[LOCATION:[^\]]+\]/g, "")
    .replace(/\[SHORT_REST\]/g, "")
    .replace(/\[LONG_REST\]/g, "")
    .replace(/\[SPELL_CAST:[^\]]+\]/g, "")
    .replace(/\[CONDITION_ADD:[^\]]+\]/g, "")
    .replace(/\[CONDITION_REMOVE:[^\]]+\]/g, "")
    .replace(/\[DEATH_SAVE:[^\]]+\]/gi, "")
    .trim()

  parsed.narration = cleanNarration

  return parsed
}

