/** Parser for DM responses to extract game state changes */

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
  DICE_ROLL: /🎲\s*ROLL:\s*([^\(]+)\s*for\s*([^\(]+)\s*\(DC\s*(\d+)\)/,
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

  // Check for dice roll request
  const diceMatch = response.match(TAGS.DICE_ROLL)
  if (diceMatch) {
    parsed.diceRollRequested = {
      expression: diceMatch[1].trim(),
      purpose: diceMatch[2].trim(),
      dc: diceMatch[3] ? parseInt(diceMatch[3], 10) : undefined,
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

interface PlayerSnapshot {
  hit_points: number
  max_hit_points: number
  gold: number
  experience_points: number
  level: number
  inventory_notes?: string | null
}

/** Apply parsed state changes to player */
export async function applyStateChanges(
  player: PlayerSnapshot,
  parsed: ParsedDMResponse,
): Promise<Record<string, number | string>> {
  const updates: Record<string, number | string> = {}

  if (parsed.damageTaken > 0) {
    updates.hit_points = Math.max(0, player.hit_points - parsed.damageTaken)
  }

  if (parsed.healed > 0) {
    updates.hit_points = Math.min(player.max_hit_points, player.hit_points + parsed.healed)
  }

  if (parsed.goldGained > 0 || parsed.goldLost > 0) {
    const netGold = parsed.goldGained - parsed.goldLost
    updates.gold = player.gold + netGold
  }

  if (parsed.xpGained > 0) {
    const newXp = player.experience_points + parsed.xpGained
    updates.experience_points = newXp

    // Check for level up (every 300 XP = next level)
    const newLevel = Math.floor(newXp / 300) + 1
    if (newLevel > player.level) {
      updates.level = newLevel
      updates.max_hit_points = player.max_hit_points + 6 // Average d8 roll
      updates.hit_points = Math.min(updates.max_hit_points, player.hit_points + 6)
    }
  }

  if (parsed.newLocation) {
    updates.location = parsed.newLocation
  }

  // Add items to inventory
  for (const item of parsed.itemsGained) {
    // This would be stored in a separate inventory table in a full implementation
    // For now, we'll just track in player notes
    updates.inventory_notes = (player.inventory_notes || "") + `\n- ${item.name} (${item.type}, ${item.value}gp)`
  }

  return updates
}
