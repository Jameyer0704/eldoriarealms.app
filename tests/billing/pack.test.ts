import { describe, expect, it } from "vitest"
import { quotaDecision, quotaWindowStart, dayStartUtc } from "@/lib/billing/quota-math"
import {
  keepsakeGrantFromCheckout,
  paymentIntentFromStripeObject,
  turnPackGrantFromCheckout,
} from "@/lib/billing/pack"
import { keepsakeProductsForMarker } from "@/lib/billing/cosmetics"

describe("quotaDecision", () => {
  it("spends included allowance before banked turns", () => {
    expect(quotaDecision({ used: 9, limit: 12, credits: 5, cost: 1 })).toEqual({
      allowed: true,
      creditSpend: 0,
    })
  })

  it("covers only the shortfall with credits", () => {
    expect(quotaDecision({ used: 11, limit: 12, credits: 5, cost: 2 })).toEqual({
      allowed: true,
      creditSpend: 1,
    })
  })

  it("refuses when credits cannot cover the shortfall", () => {
    expect(quotaDecision({ used: 12, limit: 12, credits: 0, cost: 1 })).toEqual({
      allowed: false,
      creditSpend: 0,
    })
  })
})

describe("quota windows", () => {
  it("free refills at UTC midnight and paid refills on the first", () => {
    const now = new Date(Date.UTC(2026, 5, 9, 23, 30))
    expect(quotaWindowStart("free", now).toISOString()).toBe(dayStartUtc(now).toISOString())
    expect(quotaWindowStart("basic", now).toISOString()).toBe("2026-06-01T00:00:00.000Z")
  })
})

describe("turn pack grant", () => {
  const paid = {
    id: "cs_test_1",
    mode: "payment" as const,
    payment_status: "paid" as const,
    metadata: { kind: "turn_pack", userId: "user_1", turns: "40" },
    payment_intent: "pi_1",
  }

  it("grants a paid turn-pack checkout", () => {
    expect(turnPackGrantFromCheckout(paid)).toEqual({
      userId: "user_1",
      turns: 40,
      checkoutSessionId: "cs_test_1",
      paymentIntentId: "pi_1",
    })
  })

  it("does not grant a checkout that is not paid yet", () => {
    expect(turnPackGrantFromCheckout({ ...paid, payment_status: "unpaid" })).toBeNull()
  })

  it("does not grant a subscription checkout", () => {
    expect(turnPackGrantFromCheckout({ ...paid, mode: "subscription" })).toBeNull()
  })

  it("reads a payment intent from a refund or dispute object", () => {
    expect(paymentIntentFromStripeObject({ payment_intent: "pi_9" })).toBe("pi_9")
    expect(paymentIntentFromStripeObject({ payment_intent: { id: "pi_8" } })).toBe("pi_8")
    expect(paymentIntentFromStripeObject({})).toBeNull()
  })
})

describe("keepsake pack grant", () => {
  const paid = {
    id: "cs_ks_1",
    mode: "payment" as const,
    payment_status: "paid" as const,
    metadata: {
      kind: "keepsake_pack",
      userId: "user_1",
      product: "journal_themes",
      markerTurns: "910002",
    },
    payment_intent: "pi_ks",
  }

  it("grants cosmetic markers from paid checkout metadata", () => {
    const grant = keepsakeGrantFromCheckout(paid)
    expect(grant?.markerTurns).toBe(910_002)
    expect(keepsakeProductsForMarker(grant!.markerTurns)).toEqual(["journal_themes"])
  })

  it("expands bundle marker to all cosmetic products", () => {
    expect(keepsakeProductsForMarker(910_100)).toEqual([
      "portrait_styles",
      "journal_themes",
      "hero_outfits",
    ])
  })

  it("ignores unpaid or wrong-kind sessions", () => {
    expect(keepsakeGrantFromCheckout({ ...paid, payment_status: "unpaid" })).toBeNull()
    expect(keepsakeGrantFromCheckout({ ...paid, metadata: { kind: "turn_pack" } })).toBeNull()
  })
})
