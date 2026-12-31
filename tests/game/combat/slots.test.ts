import { describe, expect, it } from "vitest"
import {
  canCastSpell,
  resetSpellSlots,
  restoreSpellSlotsOnShortRest,
  spendSpellSlot,
} from "@/lib/game/combat/slots"

describe("spendSpellSlot", () => {
  it("does not spend a slot for a cantrip", () => {
    const result = spendSpellSlot({ "1": 2 }, 0)
    expect(result).toEqual({ ok: true, slots: { "1": 2 } })
  })

  it("decrements the matching slot level", () => {
    const result = spendSpellSlot({ "1": 2, "2": 1 }, 1)
    expect(result).toEqual({ ok: true, slots: { "1": 1, "2": 1 } })
  })

  it("refuses a leveled spell when that slot is empty", () => {
    const result = spendSpellSlot({ "1": 0 }, 1)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toMatch(/slot/i)
  })

  it("never writes a negative slot count", () => {
    const result = spendSpellSlot({ "1": 0 }, 1)
    expect(result.ok).toBe(false)
  })
})

describe("resetSpellSlots", () => {
  it("restores every slot to its maximum on a long rest", () => {
    expect(resetSpellSlots({ "1": 2, "2": 1 })).toEqual({ "1": 2, "2": 1 })
  })
})

describe("restoreSpellSlotsOnShortRest", () => {
  it("restores warlock pact slots on a short rest", () => {
    expect(restoreSpellSlotsOnShortRest("Warlock", { "1": 0 }, { "1": 1 })).toEqual({ "1": 1 })
  })

  it("leaves other casters unchanged on a short rest", () => {
    expect(restoreSpellSlotsOnShortRest("Wizard", { "1": 1 }, { "1": 2 })).toEqual({ "1": 1 })
  })
})

describe("canCastSpell", () => {
  it("allows cantrips with no remaining slots", () => {
    expect(canCastSpell({}, 0)).toBe(true)
  })

  it("blocks a leveled spell with no remaining slots", () => {
    expect(canCastSpell({ "1": 0 }, 1)).toBe(false)
  })
})
