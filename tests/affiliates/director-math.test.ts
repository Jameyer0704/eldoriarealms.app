import { describe, expect, it } from "vitest"
import { conversionFromSubscription, owedCents } from "@/lib/affiliates/director-math"

describe("director-math", () => {
  it("conversionFromSubscription is false without a subscription id or canceled statuses", () => {
    expect(
      conversionFromSubscription({
        referredUserId: "u1",
        stripeSubscriptionId: null,
        status: "active",
      }),
    ).toBe(false)
    expect(
      conversionFromSubscription({
        referredUserId: "u1",
        stripeSubscriptionId: "",
        status: "active",
      }),
    ).toBe(false)
    expect(
      conversionFromSubscription({
        referredUserId: "u1",
        stripeSubscriptionId: "sub_1",
        status: "canceled",
      }),
    ).toBe(false)
    expect(
      conversionFromSubscription({
        referredUserId: "u1",
        stripeSubscriptionId: "sub_1",
        status: "incomplete",
      }),
    ).toBe(false)
  })

  it("conversionFromSubscription is true for active trialing past_due", () => {
    for (const status of ["active", "trialing", "past_due"]) {
      expect(
        conversionFromSubscription({
          referredUserId: "u1",
          stripeSubscriptionId: "sub_1",
          status,
        }),
      ).toBe(true)
    }
  })

  it("owedCents sums payable and pending hold and clamps at 0", () => {
    expect(owedCents({ payableCents: 100, pendingHoldCents: 50 })).toBe(150)
    expect(owedCents({ payableCents: -20, pendingHoldCents: 10 })).toBe(0)
  })
})