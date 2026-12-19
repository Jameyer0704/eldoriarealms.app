import { describe, expect, it, vi } from "vitest"
import * as bonds from "@/lib/game/bonds-stub"
import { applyGiftToNpc, NO_ONE_TO_GIFT, planGift } from "@/lib/game/gift-flow"

describe("gift flow", () => {
  it("returns no one present copy", () => {
    const plan = planGift({
      itemId: "i_honey_cakes",
      locationId: "loc_salt_archive",
      memory: { clock: { day: 1, time: "morning" } },
    })
    expect("error" in plan).toBe(false)
    if ("error" in plan) return
    expect(plan.recipients).toHaveLength(0)
    expect(plan.emptyMessage).toBe(NO_ONE_TO_GIFT)
  })

  it("calls applyBondEvent with gift_loved for loved item", () => {
    const spy = vi.spyOn(bonds, "applyBondEvent")
    applyGiftToNpc({
      itemId: "i_pear_blossom_comb",
      npcId: "ysra_venn",
      memory: { clock: { day: 3, time: "dusk" } },
      bond: {
        npcId: "ysra_venn",
        meters: { affinity: 2, trust: 1, tension: 0 },
        stage: "friend",
        romanceable: true,
        giftsReceived: [],
        affinityFromGifts: 0,
      },
    })
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({
        npcId: "ysra_venn",
        kind: "gift_loved",
        giftItemId: "i_pear_blossom_comb",
        day: 3,
      }),
    )
    spy.mockRestore()
  })
})