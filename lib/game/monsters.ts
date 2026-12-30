/**
 * Compact SRD-derived monster stat block lookup for combat resolution.
 * Matching is fuzzy (case-insensitive words) so DM-named enemies like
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

// Match whole words in decorated names, so a pirate never inherits rat stats.
const names = MONSTERS.map(stats => ({
  stats,
  pattern: new RegExp(`\\b${stats.name.replace(/wolf$/, "wol(?:f|ves)")}s?\\b`),
})).sort((a, b) => b.stats.name.length - a.stats.name.length)

export function lookupMonster(name: string): MonsterStats | null {
  const needle = name.toLowerCase().replace(/[\s_-]+/g, " ")
  return names.find(({ pattern }) => pattern.test(needle))?.stats ?? null
}

/** AC tracks proficiency. Spread the old four-level HP jumps over individual levels. */
export function defaultMonsterStats(name: string, partyLevel: number): MonsterStats {
  const steps = Math.max(0, Math.min(19, Math.trunc(partyLevel) - 1 || 0))
  const band = Math.floor(steps / 4)
  const dice = 2 + Math.floor((steps * 3) / 4)
  const bonus = 2 + Math.ceil((steps * steps) / 5)
  return {
    name: name.toLowerCase(),
    ac: 12 + band,
    hitDice: `${dice}d8+${bonus}`,
    avgHp: Math.floor(dice * 4.5 + bonus),
    cr: band + 0.5,
  }
}
