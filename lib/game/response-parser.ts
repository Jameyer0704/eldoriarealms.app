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
}

const TAGS = {
  ITEM_GAINED: /\[ITEM_GAINED:\s*([^,]+),\s*type:([^,]+),\s*value:(\d+)\]/g,
  GOLD_GAINED: /\[GOLD_GAINED:\s*(\d+)\]/g,
  GOLD_LOST: /\[GOLD_LOST:\s*(\d+)\]/g,
  XP_GAINED: /\[XP_GAINED:\s*(\d+)\]/g,
  DAMAGE: /\[DAMAGE:\s*(\d+)\]/g,
  HEAL: /\[HEAL:\s*(\d+)\]/g,
  LOCATION: /\[LOCATION:\s*([^\]]+)\]/g,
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

  // Check for dice roll request — delegate to the single canonical parser
  const rollReq = parseRollRequest(response)
  if (rollReq) {
    parsed.diceRollRequested = {
      expression: rollReq.dice,
      purpose: rollReq.purpose,
      dc: rollReq.dc,
    }
  }

  // Remove tags from narration
  const cleanNarration = response
    .replace(/\[ITEM_GAINED:[^\]]+\]/g, "")
    .replace(/\[GOLD_GAINED:[^\]]+\]/g, "")
    .replace(/\[GOLD_LOST:[^\]]+\]/g, "")
    .replace(/\[XP_GAINED:[^\]]+\]/g, "")
    .replace(/\[DAMAGE:[^\]]+\]/g, "")
    .replace(/\[HEAL:[^\]]+\]/g, "")
    .replace(/\[LOCATION:[^\]]+\]/g, "")
    .trim()

  parsed.narration = cleanNarration

  return parsed
}

