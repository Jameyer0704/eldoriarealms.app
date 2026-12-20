import { describe, expect, it } from "vitest"
import { BRENNA_KESTREL, SABLE_MARR } from "@/lib/world/cast/brenna-sable"
import { resolveCastLeadGiftKind } from "@/lib/world/cast/gift-taste"
import {
  CAST_LEAD_IDS,
  CAST_ROMANCE_LEADS,
  castLeadById,
} from "@/lib/world/cast/leads"
import { assertAudienceParity, assertGenderDepthParity } from "@/lib/world/cast/parity"

describe("cast romance leads roster", () => {
  it("registers all 25 leads with parity invariants", () => {
    expect(assertAudienceParity(CAST_ROMANCE_LEADS)).toEqual([])
    expect(assertGenderDepthParity(CAST_ROMANCE_LEADS)).toEqual([])
    expect(CAST_LEAD_IDS).toHaveLength(25)
  })

  it("re-exports Brenna and Sable profiles without duplicate ids", () => {
    const brenna = castLeadById(BRENNA_KESTREL.id)
    const sable = castLeadById(SABLE_MARR.id)
    expect(brenna?.name).toBe("Brenna Kestrel")
    expect(sable?.giftTaste.loved).toContain("i_am_war_draught")
    expect(new Set(CAST_LEAD_IDS).size).toBe(25)
  })

  it("includes Moonpetal Grove schedule for Ysra after friend", () => {
    const ysra = castLeadById("ysra_venn")
    expect(ysra?.moonpetalGroveEligible).toBe(true)
    expect(ysra?.schedule.some((s) => s.locationId === "loc_moonpetal_grove")).toBe(true)
  })

  it("resolves authored gift tastes for harbor leads", () => {
    expect(resolveCastLeadGiftKind("ysra_venn", "i_pear_blossom_comb")).toBe("gift_loved")
    expect(resolveCastLeadGiftKind("ysra_venn", "i_court_perfume")).toBe("gift_disliked")
    expect(resolveCastLeadGiftKind("cael_maren", "i_ferry_rope_bracelet")).toBe("gift_hated")
  })
})