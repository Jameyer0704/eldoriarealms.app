import { describe, expect, it } from "vitest"
import {
  resolveCheckDiceBonuses,
  sumEquipmentBonuses,
} from "@/lib/game/items/equipment"
import { MAX_TOTAL_DICE_BONUS } from "@/lib/game/items/dice-cap"

describe("equipment dice bonuses", () => {
  it("sums scoped bonuses from loadout", () => {
    const loadout = {
      accessory: "i_hollow_crown_signet",
      focus: "i_sg_vault_prism",
    }
    expect(sumEquipmentBonuses(loadout, "skill", { skill: "insight" })).toBe(2)
    expect(sumEquipmentBonuses(loadout, "spell")).toBe(2)
  })

  it("enforces +4 cap across gear, consumable, and magic item buffs", () => {
    const loadout = {
      accessory: "i_boss_vespera_diadem",
      weapon: "i_leg_cindervow",
    }
    const resolved = resolveCheckDiceBonuses({
      loadout,
      kind: "attack",
      consumableBuff: 2,
      magicItemBuff: 1,
    })
    expect(resolved.gearRaw).toBeGreaterThan(MAX_TOTAL_DICE_BONUS)
    expect(resolved.totalItemBonus).toBe(MAX_TOTAL_DICE_BONUS)
  })

  it("respects dusk condition on silk cloak stealth", () => {
    const loadout = { cloak: "i_sw_silk_cloak" }
    expect(
      sumEquipmentBonuses(loadout, "skill", {
        skill: "stealth",
        timeOfDay: "morning",
      }),
    ).toBe(0)
    expect(
      sumEquipmentBonuses(loadout, "skill", {
        skill: "stealth",
        timeOfDay: "dusk",
      }),
    ).toBe(2)
  })
})