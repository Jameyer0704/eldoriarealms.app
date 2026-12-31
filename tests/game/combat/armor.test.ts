import { describe, expect, it } from "vitest"
import { armorClassFromGear, syncPlayerArmorClass } from "@/lib/game/combat/armor"
import type { CombatGearItem, CombatPlayerSnapshot } from "@/lib/game/combat/types"

const fighter: CombatPlayerSnapshot = {
  id: "p1",
  name: "Mira",
  characterClass: "fighter",
  level: 1,
  hp: 12,
  maxHp: 12,
  storedAc: 12,
  strength: 16,
  dexterity: 14,
  constitution: 12,
  intelligence: 10,
  wisdom: 10,
  charisma: 10,
  spellSlots: {},
  spellSlotsMax: {},
  gold: 0,
  xp: 0,
}

const chainMail = (equipped: boolean): CombatGearItem => ({
  id: "mail",
  name: "Chain Mail",
  itemType: "armor",
  equipped,
  quantity: 1,
  armorBonus: 16,
  armorCategory: "heavy",
})

const shield = (equipped: boolean): CombatGearItem => ({
  id: "shield",
  name: "Shield",
  itemType: "armor",
  equipped,
  quantity: 1,
  armorBonus: 2,
  armorCategory: "shield",
})

describe("armorClassFromGear", () => {
  it("uses unarmored 10 + DEX when no armor is equipped", () => {
    expect(armorClassFromGear(fighter, [chainMail(false)])).toBe(12)
  })

  it("recomputes AC from equipped heavy armor instead of the stored value", () => {
    expect(armorClassFromGear(fighter, [chainMail(true)])).toBe(16)
  })

  it("adds a shield on top of equipped armor", () => {
    expect(armorClassFromGear(fighter, [chainMail(true), shield(true)])).toBe(18)
  })

  it("ignores unequipped armor bonuses", () => {
    expect(armorClassFromGear(fighter, [chainMail(false), shield(false)])).toBe(12)
  })
})

describe("syncPlayerArmorClass", () => {
  it("replaces a stale stored AC after gear is equipped", () => {
    const stale = { ...fighter, storedAc: 12 }
    const synced = syncPlayerArmorClass(stale, [chainMail(true)])
    expect(synced.storedAc).toBe(16)
  })

  it("drops AC back to unarmored after the armor is unequipped", () => {
    const armored = { ...fighter, storedAc: 16 }
    const synced = syncPlayerArmorClass(armored, [chainMail(false)])
    expect(synced.storedAc).toBe(12)
  })
})
