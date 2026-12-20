import { describe, expect, it } from "vitest"
import {
  rollAttack,
  calculateDamage,
  applyResistance,
  getDefaultRoundActions,
  getConditionEffect,
  WEAPON_DAMAGE,
  rollInitiative,
  weaponAttack,
} from "@/lib/game/combat"

// ── rollAttack ───────────────────────────────────────────────────────────────
// Pure resolver: takes a fixed d20 face so we can assert hit/miss/crit logic
// without touching the RNG.
describe("rollAttack", () => {
  it("a natural 1 always misses, regardless of modifier or AC", () => {
    const r = rollAttack(1, 10, 5)
    expect(r.isMiss).toBe(true)
    expect(r.hit).toBe(false)
    expect(r.critical).toBe(false)
  })

  it("a natural 20 always hits and is a critical, even versus a high AC", () => {
    const r = rollAttack(20, 0, 99)
    expect(r.critical).toBe(true)
    expect(r.hit).toBe(true)
    expect(r.isMiss).toBe(false)
  })

  it("hits when d20 + modifier meets or exceeds AC", () => {
    // 15 + 3 = 18 vs AC 18 → hit (meets)
    expect(rollAttack(15, 3, 18).hit).toBe(true)
  })

  it("misses when d20 + modifier is below AC", () => {
    // 10 + 2 = 12 vs AC 13 → miss
    const r = rollAttack(10, 2, 13)
    expect(r.hit).toBe(false)
    expect(r.isMiss).toBe(false) // not a natural-1 fumble, just a normal miss
  })

  it("reports the correct total", () => {
    expect(rollAttack(12, 4, 10).total).toBe(16)
  })
})

describe("weaponAttack", () => {
  it("uses DEX for bows and the better modifier for finesse weapons", () => {
    expect(weaponAttack("Longbow", 4, -1)).toEqual({ modifier: -1, damage: "1d8-1" })
    expect(weaponAttack("LightCrossbow", 1, 3)).toEqual({ modifier: 3, damage: "1d8+3" })
    expect(weaponAttack("heavy-crossbow", 3, -2)).toEqual({ modifier: -2, damage: "1d10-2" })
    expect(weaponAttack("light_crossbow", 1, 3)).toEqual({ modifier: 3, damage: "1d8+3" })
    expect(weaponAttack("Dagger", 1, 3)).toEqual({ modifier: 3, damage: "1d4+3" })
    expect(weaponAttack("rapier", 3, 1)).toEqual({ modifier: 3, damage: "1d8+3" })
  })

  it("rolls twice the dice on critical hits and keeps negative modifiers valid", () => {
    expect(weaponAttack("greatsword", -2, 3, true)).toEqual({ modifier: -2, damage: "4d6-2" })
    expect(weaponAttack("greataxe", 3, 2)).toEqual({ modifier: 3, damage: "1d12+3" })
    expect(weaponAttack("sword", 1, 1)).toBeNull()
  })
})

// ── calculateDamage ──────────────────────────────────────────────────────────
describe("calculateDamage", () => {
  it("sums the dice rolls and applies the modifier", () => {
    const d = calculateDamage(6, 2, 3, [4, 5])
    expect(d.dice).toBe("2d6")
    expect(d.rolls).toEqual([4, 5])
    expect(d.total).toBe(12) // 4 + 5 + 3
  })

  it("enforces a minimum of 1 damage even with a negative modifier", () => {
    // 1 + 1 - 10 = -8, clamped to 1
    expect(calculateDamage(4, 2, -10, [1, 1]).total).toBe(1)
  })

  it("zero rolls with no modifier still deals the 1 minimum", () => {
    expect(calculateDamage(6, 0, 0, []).total).toBe(1)
  })
})

// ── applyResistance ──────────────────────────────────────────────────────────
describe("applyResistance", () => {
  it("immunity nullifies all damage", () => {
    expect(applyResistance(20, false, true)).toBe(0)
    // immunity wins even if resistance is also flagged
    expect(applyResistance(20, true, true)).toBe(0)
  })

  it("resistance halves damage, rounding down", () => {
    expect(applyResistance(20, true, false)).toBe(10)
    expect(applyResistance(7, true, false)).toBe(3) // floor(3.5)
  })

  it("neither resistance nor immunity leaves damage untouched", () => {
    expect(applyResistance(13, false, false)).toBe(13)
  })
})

// ── getDefaultRoundActions ───────────────────────────────────────────────────
describe("getDefaultRoundActions", () => {
  it("a generic class gets 1 action, 0 bonus actions, 1 reaction, 30ft move", () => {
    const a = getDefaultRoundActions("Fighter")
    expect(a).toEqual({ actions: 1, bonusActions: 0, reactions: 1, movement: 30 })
  })

  it("monks and rogues get a default bonus action", () => {
    expect(getDefaultRoundActions("Monk").bonusActions).toBe(1)
    expect(getDefaultRoundActions("Rogue").bonusActions).toBe(1)
  })

  it("handles an undefined class without throwing", () => {
    expect(getDefaultRoundActions().bonusActions).toBe(0)
  })
})

// ── getConditionEffect ───────────────────────────────────────────────────────
describe("getConditionEffect", () => {
  it("returns the rules text for a known condition", () => {
    expect(getConditionEffect("poisoned")).toMatch(/disadvantage/i)
  })
})

// ── WEAPON_DAMAGE table sanity ───────────────────────────────────────────────
describe("WEAPON_DAMAGE", () => {
  it("greatsword is the 2d6 outlier; longsword is 1d8", () => {
    expect(WEAPON_DAMAGE.greatsword).toEqual({ die: 6, numDice: 2 })
    expect(WEAPON_DAMAGE.longsword).toEqual({ die: 8, numDice: 1 })
  })

  it("every weapon rolls at least one die of a real polyhedral size", () => {
    for (const [name, w] of Object.entries(WEAPON_DAMAGE)) {
      expect(w.numDice, name).toBeGreaterThanOrEqual(1)
      expect([4, 6, 8, 10, 12], name).toContain(w.die)
    }
  })
})

// ── rollInitiative (crypto RNG — assert bounds, not exact value) ──────────────
describe("rollInitiative", () => {
  it("always lands in [1+mod, 20+mod] across many rolls", () => {
    for (let i = 0; i < 200; i++) {
      const v = rollInitiative(3)
      expect(v).toBeGreaterThanOrEqual(1 + 3)
      expect(v).toBeLessThanOrEqual(20 + 3)
    }
  })
})
