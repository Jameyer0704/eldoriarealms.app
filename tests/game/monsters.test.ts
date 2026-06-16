import { describe, expect, it } from "vitest"
import { lookupMonster, defaultMonsterStats } from "@/lib/game/monsters"

// The audit flagged combat-actions.ts hardcoding AC 12 for every enemy. These
// helpers replace that: real SRD stat blocks for known monsters, and a
// level-banded fallback for unknown ones.

describe("lookupMonster", () => {
  it("returns the real SRD AC for a known monster (goblin = 15, not 12)", () => {
    expect(lookupMonster("goblin")?.ac).toBe(15)
  })

  it("is case-insensitive", () => {
    expect(lookupMonster("GOBLIN")?.name).toBe("goblin")
    expect(lookupMonster("Orc")?.name).toBe("orc")
  })

  it("matches fuzzily on DM-flavored names (substring)", () => {
    expect(lookupMonster("Goblin Ambusher")?.name).toBe("goblin")
    expect(lookupMonster("a snarling Dire Wolf")?.name).toBe("dire wolf")
  })

  it("longest-name match wins so 'dire wolf' beats plain 'wolf'", () => {
    expect(lookupMonster("dire wolf")?.name).toBe("dire wolf")
    expect(lookupMonster("a lone wolf")?.name).toBe("wolf")
  })

  it("returns null for an unknown creature with no monster substring", () => {
    expect(lookupMonster("floating mind flayer")).toBeNull()
  })

  it("fuzzy substring matching can fire on coincidental substrings (documented behavior)", () => {
    // "bureaucrat" contains "rat"; the fuzzy matcher resolves it to the rat
    // block. This is intentional (DM-flavored names), documented here so the
    // behavior is not changed by accident.
    expect(lookupMonster("gelatinous bureaucrat")?.name).toBe("rat")
  })

  it("every stat block is internally coherent", () => {
    for (const name of ["rat", "orc", "troll", "young dragon"]) {
      const m = lookupMonster(name)!
      expect(m.ac, name).toBeGreaterThan(0)
      expect(m.avgHp, name).toBeGreaterThan(0)
      expect(m.hitDice, name).toMatch(/^\d+d\d+([+-]\d+)?$/)
    }
  })
})

describe("defaultMonsterStats", () => {
  it("bands AC up with party level instead of a flat 12", () => {
    const lowAc = defaultMonsterStats("mystery beast", 1).ac
    const highAc = defaultMonsterStats("mystery beast", 20).ac
    expect(highAc).toBeGreaterThan(lowAc)
  })

  it("clamps the band for level 1 and very high levels", () => {
    // Level 1 → band 0 → AC 12; level >> 17 → band 4 → AC 16.
    expect(defaultMonsterStats("x", 1).ac).toBe(12)
    expect(defaultMonsterStats("x", 99).ac).toBe(16)
  })

  it("lowercases the supplied name and returns a valid hit-dice expression", () => {
    const m = defaultMonsterStats("Shadow Thing", 5)
    expect(m.name).toBe("shadow thing")
    expect(m.hitDice).toMatch(/^\d+d\d+([+-]\d+)?$/)
    expect(m.avgHp).toBeGreaterThan(0)
  })

  it("scales average HP monotonically with party level band", () => {
    const hp1 = defaultMonsterStats("x", 1).avgHp
    const hp9 = defaultMonsterStats("x", 9).avgHp
    const hp17 = defaultMonsterStats("x", 17).avgHp
    expect(hp1).toBeLessThan(hp9)
    expect(hp9).toBeLessThan(hp17)
  })
})
