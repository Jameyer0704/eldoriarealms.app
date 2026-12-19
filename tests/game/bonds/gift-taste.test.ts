import { describe, expect, it } from "vitest"
import { isGiftOfferText, resolveGiftKind } from "@/lib/game/bonds/gift-taste"

describe("gift taste", () => {
  it("maps starter harbor gifts", () => {
    expect(resolveGiftKind("ysra_venn", "i_pear_blossom_comb")).toBe("gift_loved")
    expect(resolveGiftKind("orren_vale", "i_court_perfume")).toBe("gift_hated")
    expect(resolveGiftKind("cael_maren", "i_ferry_rope_bracelet")).toBe("gift_hated")
  })

  it("detects give/offer gift phrasing", () => {
    expect(isGiftOfferText("Offer Miri the honey cakes")).toBe(true)
    expect(isGiftOfferText("Ask about the tide")).toBe(false)
  })
})