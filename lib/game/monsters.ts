/**
 * Compact SRD-derived monster stat block lookup for combat resolution.
 * Matching is fuzzy (case-insensitive substring) so DM-named enemies like
 * "Goblin Ambusher" resolve to the goblin block. Unknown enemies get a
 * level-banded default instead of a hardcoded AC 12.
 */

export interface MonsterStats {
  name: string
  ac: number
  /** Hit dice expression for rolling HP, e.g. "2d6" */
  hitDice: string
  /** Average HP fallback */
  avgHp: number
  /** Challenge rating (rough) */
  cr: number
}

const MONSTERS: MonsterStats[] = [
  { name: "rat", ac: 10, hitDice: "1d4", avgHp: 2, cr: 0 },
  { name: "bandit", ac: 12, hitDice: "2d8+2", avgHp: 11, cr: 0.125 },
  { name: "cultist", ac: 12, hitDice: "2d8", avgHp: 9, cr: 0.125 },
  { name: "kobold", ac: 12, hitDice: "2d6-2", avgHp: 5, cr: 0.125 },
  { name: "goblin", ac: 15, hitDice: "2d6", avgHp: 7, cr: 0.25 },
  { name: "skeleton", ac: 13, hitDice: "2d8+4", avgHp: 13, cr: 0.25 },
  { name: "zombie", ac: 8, hitDice: "3d8+9", avgHp: 22, cr: 0.25 },
  { name: "wolf", ac: 13, hitDice: "2d8+2", avgHp: 11, cr: 0.25 },
  { name: "orc", ac: 13, hitDice: "2d8+6", avgHp: 15, cr: 0.5 },
  { name: "hobgoblin", ac: 18, hitDice: "2d8+2", avgHp: 11, cr: 0.5 },
  { name: "gnoll", ac: 15, hitDice: "5d8", avgHp: 22, cr: 0.5 },
  { name: "bugbear", ac: 16, hitDice: "5d8+5", avgHp: 27, cr: 1 },
  { name: "dire wolf", ac: 14, hitDice: "5d10+10", avgHp: 37, cr: 1 },
  { name: "ghoul", ac: 12, hitDice: "5d8", avgHp: 22, cr: 1 },
  { name: "spider", ac: 14, hitDice: "4d10+4", avgHp: 26, cr: 1 }, // giant spider
  { name: "ogre", ac: 11, hitDice: "7d10+21", avgHp: 59, cr: 2 },
  { name: "wight", ac: 14, hitDice: "6d8+18", avgHp: 45, cr: 3 },
  { name: "owlbear", ac: 13, hitDice: "7d10+21", avgHp: 59, cr: 3 },
  { name: "troll", ac: 15, hitDice: "8d10+40", avgHp: 84, cr: 5 },
  { name: "wraith", ac: 13, hitDice: "9d8+27", avgHp: 67, cr: 5 },
  { name: "young dragon", ac: 18, hitDice: "13d10+39", avgHp: 110, cr: 8 },
]

/** Look up monster stats by (fuzzy) name; null when unknown. */
export function lookupMonster(name: string): MonsterStats | null {
  const needle = name.toLowerCase()
  // Longest-name match wins so "dire wolf" beats "wolf".
  let best: MonsterStats | null = null
  for (const m of MONSTERS) {
    if (needle.includes(m.name) && (!best || m.name.length > best.name.length)) {
      best = m
    }
  }
  return best
}

/** Stats for enemies not in the table, banded by party level. */
export function defaultMonsterStats(name: string, partyLevel: number): MonsterStats {
  const band = Math.min(4, Math.max(0, Math.floor((partyLevel - 1) / 4)))
  const acByBand = [12, 13, 14, 15, 16]
  const hpDiceByBand = ["2d8+2", "5d8+5", "8d8+16", "11d8+33", "14d8+56"]
  const avgByBand = [11, 27, 52, 82, 119]
  return {
    name: name.toLowerCase(),
    ac: acByBand[band],
    hitDice: hpDiceByBand[band],
    avgHp: avgByBand[band],
    cr: band + 0.5,
  }
}
