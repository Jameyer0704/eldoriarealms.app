import { describe, expect, it } from "vitest"
import {
  MAGIC_SCHOOLS,
  SCHOOL_DEFS,
  SPELL_CATALOG,
  DUET_SPELLS,
  spellsForSchool,
  catalogHasCoercion,
  normalizeMagicAffinity,
  DEFAULT_MAGIC_AFFINITY,
  getSpellById,
  MAX_STACKED_DICE_MODIFIER,
  capStackedItemBonus,
  resolveCastingModifier,
  formatSpellRollLine,
  bondResonanceCastBonus,
  duetSpellUnlocked,
  canCastDuetSpell,
  resolveSpellCast,
  buildSpellCastRoll,
  GRIMOIRE_COPY,
} from "@/lib/game/magic"
import { parseRollRequest } from "@/lib/game/roll-request"

describe("magic schools", () => {
  it("defines all five schools with metadata", () => {
    expect(MAGIC_SCHOOLS).toHaveLength(5)
    for (const id of MAGIC_SCHOOLS) {
      expect(SCHOOL_DEFS[id].id).toBe(id)
      expect(SCHOOL_DEFS[id].name.length).toBeGreaterThan(0)
    }
  })

  it("indexes three tiered spells per school in the catalog", () => {
    for (const school of MAGIC_SCHOOLS) {
      const list = spellsForSchool(school)
      expect(list).toHaveLength(3)
      expect(list.map((s) => s.tier).sort()).toEqual([1, 2, 3])
    }
  })

  it("defaults unknown magic affinity to tidecraft", () => {
    expect(normalizeMagicAffinity(undefined)).toBe(DEFAULT_MAGIC_AFFINITY)
    expect(normalizeMagicAffinity("not_a_school")).toBe("tidecraft")
    expect(normalizeMagicAffinity("starweaving")).toBe("starweaving")
  })
})

describe("spell catalog integrity", () => {
  it("uses tier DCs 11 / 14 / 17", () => {
    expect(getSpellById("sp_salt_veil")?.dc).toBe(11)
    expect(getSpellById("sp_current_pull")?.dc).toBe(14)
    expect(getSpellById("sp_abyssal_undertow")?.dc).toBe(17)
  })

  it("includes four signature duet spells", () => {
    expect(DUET_SPELLS).toHaveLength(4)
    const ids = DUET_SPELLS.map((s) => s.cost.duetNpcId).sort()
    expect(ids).toEqual(["lord_cael_maren", "miri", "orren_vale", "ysra_venn"])
  })

  it("has zero coercion or love-potion spells", () => {
    expect(catalogHasCoercion()).toBe(false)
    expect(SPELL_CATALOG.every((s) => !s.name.toLowerCase().includes("love potion"))).toBe(
      true,
    )
  })
})

describe("stacked dice modifier cap", () => {
  it("caps item bonuses at +4", () => {
    expect(MAX_STACKED_DICE_MODIFIER).toBe(4)
    expect(capStackedItemBonus([2, 2, 2])).toBe(4)
    expect(capStackedItemBonus([1, 1])).toBe(2)
    expect(capStackedItemBonus([-1, 5])).toBe(4)
  })

  it("applies cap inside full casting modifier resolution", () => {
    const r = resolveCastingModifier({
      spellcastingMod: 3,
      proficiencyBonus: 2,
      itemBonuses: [3, 2, 1],
    })
    expect(r.itemBonusApplied).toBe(4)
    expect(r.total).toBe(9)
  })
})

describe("d20 spell casting", () => {
  it("formats a parseable canonical roll line", () => {
    const line = formatSpellRollLine("Salt Veil", 7, 11)
    expect(line).toBe("🎲 ROLL: d20+7 for Salt Veil (DC 11)")
    const parsed = parseRollRequest(line)
    expect(parsed?.dice).toBe("d20")
    expect(parsed?.modifier).toBe(7)
    expect(parsed?.dc).toBe(11)
    expect(parsed?.purpose).toBe("Salt Veil")
  })

  it("buildSpellCastRoll includes proficiency and capped gear", () => {
    const spell = getSpellById("sp_salt_veil")!
    const { line, modifier } = buildSpellCastRoll({
      spell,
      statScore: 16,
      proficiencyBonus: 2,
      itemSpellBonuses: [2, 2, 2],
    })
    expect(modifier.itemBonusApplied).toBe(4)
    expect(modifier.total).toBe(3 + 2 + 4)
    expect(line).toContain("d20+9")
  })

  it("resolves nat 20 critical cast with slot refund", () => {
    const r = resolveSpellCast(20, 5, 14)
    expect(r.outcome).toBe("critical_cast")
    expect(r.refundSlot).toBe(true)
    expect(r.consumesResource).toBe(false)
  })

  it("resolves nat 1 wild surge", () => {
    const r = resolveSpellCast(1, 10, 11)
    expect(r.outcome).toBe("wild_surge")
    expect(r.consumesResource).toBe(true)
    expect(r.complicationNote).toMatch(/Wild Surge/i)
  })

  it("fail forward on miss still consumes resource", () => {
    const r = resolveSpellCast(8, 2, 14)
    expect(r.outcome).toBe("fail_forward")
    expect(r.meetsDc).toBe(false)
    expect(r.consumesResource).toBe(true)
    expect(r.failForwardNote).toBeTruthy()
  })

  it("ordinary success consumes slot", () => {
    const r = resolveSpellCast(15, 2, 14)
    expect(r.outcome).toBe("success")
    expect(r.consumesResource).toBe(true)
  })
})

describe("Duet Magic", () => {
  it("grants +1 resonance at friend when love interest present", () => {
    expect(bondResonanceCastBonus("friend", true, false)).toBe(1)
    expect(bondResonanceCastBonus("spark", true, false)).toBe(1)
    expect(bondResonanceCastBonus("friend", true, true)).toBe(0)
    expect(bondResonanceCastBonus("friend", false, false)).toBe(0)
    expect(bondResonanceCastBonus("acquaintance", true, false)).toBe(0)
  })

  it("locks duet spells below spark", () => {
    expect(duetSpellUnlocked("friend")).toBe(false)
    expect(duetSpellUnlocked("spark")).toBe(true)
    expect(duetSpellUnlocked("beloved")).toBe(true)
  })

  it("canCastDuetSpell requires spark and NPC present", () => {
    const storm = getSpellById("duet_storm_glass_crossing")!
    expect(
      canCastDuetSpell(storm, { bondStage: "friend", npcPresentInScene: true }).ok,
    ).toBe(false)
    expect(
      canCastDuetSpell(storm, { bondStage: "spark", npcPresentInScene: false }).ok,
    ).toBe(false)
    expect(
      canCastDuetSpell(storm, { bondStage: "spark", npcPresentInScene: true }).ok,
    ).toBe(true)
  })

  it("adds duet resonance into buildSpellCastRoll once per encounter rules", () => {
    const spell = getSpellById("sp_astral_sight")!
    const withRes = buildSpellCastRoll({
      spell,
      statScore: 14,
      proficiencyBonus: 2,
      loveInterestPresent: true,
      resonanceUsedThisEncounter: false,
      duetCtx: { bondStage: "friend", npcPresentInScene: true },
    })
    const spent = buildSpellCastRoll({
      spell,
      statScore: 14,
      proficiencyBonus: 2,
      loveInterestPresent: true,
      resonanceUsedThisEncounter: true,
      duetCtx: { bondStage: "friend", npcPresentInScene: true },
    })
    expect(withRes.modifier.total - spent.modifier.total).toBe(1)
  })
})

describe("Grimoire copy", () => {
  it("matches Wren spec strings", () => {
    expect(GRIMOIRE_COPY.panelTitle).toBe("Grimoire")
    expect(GRIMOIRE_COPY.tabSpells).toBe("Spells")
    expect(GRIMOIRE_COPY.tabDuet).toBe("Duet Magic")
    expect(GRIMOIRE_COPY.cast).toBe("Cast")
    expect(GRIMOIRE_COPY.duetLock("Ysra Venn")).toBe(
      "Reach Spark with Ysra Venn to unlock this duet.",
    )
    expect(GRIMOIRE_COPY.empty).toBe(
      "No spells learned yet. Magic answers when the realm tests you.",
    )
  })
})