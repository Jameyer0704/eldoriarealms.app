import { describe, expect, it } from "vitest"
import { applyBondEvent } from "@/lib/game/bonds/apply-bond-event"

const base = {
  npcId: "ysra_venn",
  meters: { affinity: 0, trust: 0, tension: 0 },
  stage: "friend" as const,
  romanceable: true,
  day: 1,
  giftsReceived: [] as string[],
  affinityFromGifts: 0,
}

describe("applyBondEvent meter table", () => {
  const cases: Array<{
    kind: string
    expected: { affinity: number; trust: number; tension: number }
    stage?: typeof base.stage
    meters?: (typeof base)["meters"]
  }> = [
    { kind: "kindness", expected: { affinity: 1, trust: 0, tension: 0 } },
    { kind: "flirt", expected: { affinity: 1, trust: 0, tension: 1 }, stage: "friend" },
    { kind: "shared_moment", expected: { affinity: 1, trust: 1, tension: 0 } },
    { kind: "gift_loved", expected: { affinity: 2, trust: 1, tension: 0 } },
    {
      kind: "promise_broken",
      expected: { affinity: -1, trust: -2, tension: 1 },
      meters: { affinity: 3, trust: 5, tension: 0 },
    },
    {
      kind: "betrayed",
      expected: { affinity: -3, trust: -2, tension: 2 },
      meters: { affinity: 5, trust: 6, tension: 0 },
    },
    { kind: "apology", expected: { affinity: 0, trust: 1, tension: 0 } },
  ]

  for (const c of cases) {
    it(`applies ${c.kind}`, () => {
      const meters = c.meters ?? base.meters
      const r = applyBondEvent({ ...base, kind: c.kind, stage: c.stage ?? "confidant", meters })
      expect(r.applied).toBe(true)
      expect(r.deltas).toEqual(c.expected)
      expect(r.meters.affinity).toBe(meters.affinity + c.expected.affinity)
    })
  }

  it("ignores unknown kind without throw", () => {
    const r = applyBondEvent({ ...base, kind: "not_a_real_kind" })
    expect(r.applied).toBe(false)
    expect(r.ignoredReason).toBe("unknown_kind")
    expect(r.meters).toEqual(base.meters)
  })

  it("counts only one gift per npc per day", () => {
    const first = applyBondEvent({ ...base, kind: "gift_loved", giftItemId: "i_honey_cakes" })
    expect(first.applied).toBe(true)
    const second = applyBondEvent({
      ...base,
      kind: "gift_loved",
      meters: first.meters,
      lastGiftDay: first.lastGiftDay,
      giftsReceived: first.giftsReceived,
      affinityFromGifts: first.affinityFromGifts,
      day: 1,
    })
    expect(second.applied).toBe(false)
    expect(second.ignoredReason).toBe("gift_already_counted_today")
  })

  it("cannot raise affinity above 6 from gifts alone when trust is low", () => {
    const state = {
      ...base,
      meters: { affinity: 5, trust: 1, tension: 0 },
      affinityFromGifts: 5,
    }
    const r = applyBondEvent({
      ...state,
      kind: "gift_loved",
      giftItemId: "i_honey_cakes",
    })
    expect(r.applied).toBe(true)
    expect(r.meters.affinity).toBeLessThanOrEqual(6)
    const blocked = applyBondEvent({
      ...state,
      meters: { affinity: 6, trust: 1, tension: 0 },
      affinityFromGifts: 6,
      lastGiftDay: undefined,
      kind: "gift_liked",
      giftItemId: "i_pear",
    })
    expect(blocked.applied).toBe(false)
    expect(blocked.ignoredReason).toBe("gift_affinity_cap")
  })

  it("rejects flirt before friend stage", () => {
    const r = applyBondEvent({ ...base, kind: "flirt", stage: "acquaintance" })
    expect(r.applied).toBe(false)
    expect(r.ignoredReason).toBe("flirt_unreceptive")
  })
})