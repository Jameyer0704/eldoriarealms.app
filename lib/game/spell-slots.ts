/**
 * D&D 5e SRD spell-slot progression for every casting class.
 *
 * - Full casters (Wizard, Cleric, Druid, Bard, Sorcerer): standard table.
 * - Half casters (Paladin, Ranger): half progression, no slots at level 1.
 * - Warlock: Pact Magic — few slots, all at the same (rising) level, refreshed
 *   on short rest (handled by the rest logic in game-engine-actions).
 *
 * Slot maps are keyed by spell level as a string ("1".."9"), matching the
 * players.spell_slots / spell_slots_max jsonb columns.
 */

export type SlotMap = Record<string, number>

// Standard full-caster table, index = character level 1..20.
const FULL_CASTER: number[][] = [
  // [1st..9th]
  [2, 0, 0, 0, 0, 0, 0, 0, 0], // 1
  [3, 0, 0, 0, 0, 0, 0, 0, 0], // 2
  [4, 2, 0, 0, 0, 0, 0, 0, 0], // 3
  [4, 3, 0, 0, 0, 0, 0, 0, 0], // 4
  [4, 3, 2, 0, 0, 0, 0, 0, 0], // 5
  [4, 3, 3, 0, 0, 0, 0, 0, 0], // 6
  [4, 3, 3, 1, 0, 0, 0, 0, 0], // 7
  [4, 3, 3, 2, 0, 0, 0, 0, 0], // 8
  [4, 3, 3, 3, 1, 0, 0, 0, 0], // 9
  [4, 3, 3, 3, 2, 0, 0, 0, 0], // 10
  [4, 3, 3, 3, 2, 1, 0, 0, 0], // 11
  [4, 3, 3, 3, 2, 1, 0, 0, 0], // 12
  [4, 3, 3, 3, 2, 1, 1, 0, 0], // 13
  [4, 3, 3, 3, 2, 1, 1, 0, 0], // 14
  [4, 3, 3, 3, 2, 1, 1, 1, 0], // 15
  [4, 3, 3, 3, 2, 1, 1, 1, 0], // 16
  [4, 3, 3, 3, 2, 1, 1, 1, 1], // 17
  [4, 3, 3, 3, 3, 1, 1, 1, 1], // 18
  [4, 3, 3, 3, 3, 2, 1, 1, 1], // 19
  [4, 3, 3, 3, 3, 2, 2, 1, 1], // 20
]

// Half-caster table (Paladin/Ranger), index = character level 1..20.
const HALF_CASTER: number[][] = [
  [0, 0, 0, 0, 0], // 1
  [2, 0, 0, 0, 0], // 2
  [3, 0, 0, 0, 0], // 3
  [3, 0, 0, 0, 0], // 4
  [4, 2, 0, 0, 0], // 5
  [4, 2, 0, 0, 0], // 6
  [4, 3, 0, 0, 0], // 7
  [4, 3, 0, 0, 0], // 8
  [4, 3, 2, 0, 0], // 9
  [4, 3, 2, 0, 0], // 10
  [4, 3, 3, 0, 0], // 11
  [4, 3, 3, 0, 0], // 12
  [4, 3, 3, 1, 0], // 13
  [4, 3, 3, 1, 0], // 14
  [4, 3, 3, 2, 0], // 15
  [4, 3, 3, 2, 0], // 16
  [4, 3, 3, 3, 1], // 17
  [4, 3, 3, 3, 1], // 18
  [4, 3, 3, 3, 2], // 19
  [4, 3, 3, 3, 2], // 20
]

// Warlock Pact Magic: [slot count, slot level] by character level 1..20.
const WARLOCK: Array<[number, number]> = [
  [1, 1], [2, 1], [2, 2], [2, 2], [2, 3], [2, 3], [2, 4], [2, 4], [2, 5], [2, 5],
  [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [4, 5], [4, 5], [4, 5], [4, 5],
]

const FULL_CASTERS = new Set(["wizard", "cleric", "bard", "sorcerer", "druid"])
const HALF_CASTERS = new Set(["paladin", "ranger"])

function rowToMap(row: number[]): SlotMap {
  const map: SlotMap = {}
  row.forEach((count, i) => {
    if (count > 0) map[String(i + 1)] = count
  })
  return map
}

/** Max spell slots for a class at a character level (1..20). */
export function slotsForLevel(charClass: string, level: number): SlotMap {
  const cls = charClass.toLowerCase()
  const lvl = Math.min(20, Math.max(1, Math.floor(level)))
  if (FULL_CASTERS.has(cls)) return rowToMap(FULL_CASTER[lvl - 1])
  if (HALF_CASTERS.has(cls)) return rowToMap(HALF_CASTER[lvl - 1])
  if (cls === "warlock") {
    const [count, slotLevel] = WARLOCK[lvl - 1]
    return { [String(slotLevel)]: count }
  }
  return {}
}

/** Highest spell level this class can cast at this character level (0 = none). */
export function maxCastableSpellLevel(charClass: string, level: number): number {
  const slots = slotsForLevel(charClass, level)
  return Object.keys(slots).reduce((max, k) => Math.max(max, parseInt(k, 10)), 0)
}

/** Whether the class has any spellcasting at any level. */
export function isCaster(charClass: string): boolean {
  const cls = charClass.toLowerCase()
  return FULL_CASTERS.has(cls) || HALF_CASTERS.has(cls) || cls === "warlock"
}
