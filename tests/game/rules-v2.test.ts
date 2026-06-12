import { describe, it, expect } from "vitest"
import { startingArmorClass, racialAbilityBonuses, spellSlotsForLevel1 } from "@/lib/game/progression"
import { getStartingLoadout, lookupCanonicalItem, lookupSpell } from "@/lib/game/content"
import { parseDMResponse } from "@/lib/game/response-parser"

describe("startingArmorClass", () => {
  it("heavy armor ignores dex", () => {
    expect(startingArmorClass({ dexMod: 3, conMod: 1, wisMod: 0, charClass: "fighter", equippedArmor: { armorBonus: 16, category: "heavy" } })).toBe(16)
  })
  it("medium armor caps dex at maxDexBonus", () => {
    expect(startingArmorClass({ dexMod: 3, conMod: 0, wisMod: 0, charClass: "cleric", equippedArmor: { armorBonus: 14, maxDexBonus: 2, category: "medium" } })).toBe(16)
  })
  it("light armor adds full dex", () => {
    expect(startingArmorClass({ dexMod: 3, conMod: 0, wisMod: 0, charClass: "rogue", equippedArmor: { armorBonus: 11, category: "light" } })).toBe(14)
  })
  it("shield adds +2", () => {
    expect(startingArmorClass({ dexMod: 0, conMod: 0, wisMod: 0, charClass: "fighter", equippedArmor: { armorBonus: 16, category: "heavy" }, hasShield: true })).toBe(18)
  })
  it("barbarian unarmored defense = 10 + dex + con", () => {
    expect(startingArmorClass({ dexMod: 2, conMod: 3, wisMod: 0, charClass: "barbarian" })).toBe(15)
  })
  it("monk unarmored defense = 10 + dex + wis", () => {
    expect(startingArmorClass({ dexMod: 2, conMod: 0, wisMod: 3, charClass: "monk" })).toBe(15)
  })
  it("plain unarmored = 10 + dex", () => {
    expect(startingArmorClass({ dexMod: 1, conMod: 0, wisMod: 0, charClass: "wizard" })).toBe(11)
  })
})

describe("racialAbilityBonuses", () => {
  it("elf gets +2 dexterity", () => {
    expect(racialAbilityBonuses("Elf").dex).toBe(2)
  })
  it("normalizes hyphenated race names (Half-Elf resolves)", () => {
    expect(Object.keys(racialAbilityBonuses("Half-Elf")).length).toBeGreaterThan(0)
  })
  it("unknown race returns empty object", () => {
    expect(racialAbilityBonuses("Gnomeling")).toEqual({})
  })
})

describe("spellSlotsForLevel1", () => {
  it("full casters get two 1st-level slots", () => {
    expect(spellSlotsForLevel1("Wizard")).toEqual({ "1": 2 })
  })
  it("warlock gets a single slot", () => {
    expect(spellSlotsForLevel1("Warlock")).toEqual({ "1": 1 })
  })
  it("martial classes get none", () => {
    expect(spellSlotsForLevel1("Fighter")).toEqual({})
  })
})

describe("getStartingLoadout", () => {
  it("gives a fighter gold and at least one equipped item", () => {
    const loadout = getStartingLoadout("fighter")
    expect(loadout.gold).toBeGreaterThan(0)
    expect(loadout.items.length).toBeGreaterThan(0)
    expect(loadout.items.some((i) => i.is_equipped)).toBe(true)
  })
  it("is case-insensitive on the class id", () => {
    expect(getStartingLoadout("Fighter").items.length).toBeGreaterThan(0)
  })
  it("unknown class yields an empty loadout", () => {
    expect(getStartingLoadout("bard-of-nothing")).toEqual({ gold: 0, items: [] })
  })
})

describe("lookupCanonicalItem", () => {
  it("finds a weapon and exposes its type", () => {
    expect(lookupCanonicalItem("Longsword")?.item_type).toBe("weapon")
  })
  it("handles simple plurals", () => {
    expect(lookupCanonicalItem("daggers")).toBeDefined()
  })
  it("returns undefined for unknown items", () => {
    expect(lookupCanonicalItem("Sword of Nonexistence")).toBeUndefined()
  })
})

describe("lookupSpell", () => {
  it("finds a spell by display name", () => {
    expect(lookupSpell("Fire Bolt")).toBeDefined()
  })
  it("returns undefined for unknown spells", () => {
    expect(lookupSpell("Summon Plot Hole")).toBeUndefined()
  })
})

describe("parseDMResponse — new v2 tags", () => {
  it("parses short and long rest tags", () => {
    expect(parseDMResponse("You catch your breath. [SHORT_REST]").shortRest).toBe(true)
    expect(parseDMResponse("You sleep through the night. [LONG_REST]").longRest).toBe(true)
  })
  it("parses a spell-cast slot level", () => {
    expect(parseDMResponse("Magic crackles. [SPELL_CAST: 1]").spellCastLevel).toBe(1)
  })
  it("parses condition add/remove", () => {
    const added = parseDMResponse("The toxin takes hold. [CONDITION_ADD: poisoned]")
    expect(added.conditionsAdded.map((c) => c.trim().toLowerCase())).toContain("poisoned")
    const removed = parseDMResponse("The toxin fades. [CONDITION_REMOVE: poisoned]")
    expect(removed.conditionsRemoved.map((c) => c.trim().toLowerCase())).toContain("poisoned")
  })
  it("parses a death save result", () => {
    expect(parseDMResponse("You cling to life. [DEATH_SAVE: success]").deathSave)
      .toEqual({ result: "success", count: 1 })
  })
  it("parses the nat 20/1 double-count death save form", () => {
    expect(parseDMResponse("Critical! [DEATH_SAVE: success:2]").deathSave)
      .toEqual({ result: "success", count: 2 })
    expect(parseDMResponse("Disaster! [DEATH_SAVE: failure: 2]").deathSave)
      .toEqual({ result: "failure", count: 2 })
    const stripped = parseDMResponse("Disaster! [DEATH_SAVE: failure:2]")
    expect(stripped.narration).not.toContain("[DEATH_SAVE")
  })
  it("strips the new tags from the narration shown to players", () => {
    const p = parseDMResponse("You feel whole again. [LONG_REST]")
    expect(p.narration).not.toContain("[LONG_REST]")
  })
})
