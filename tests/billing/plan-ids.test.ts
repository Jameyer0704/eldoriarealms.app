import { describe, expect, it } from "vitest"
import { checkoutPlanId, isAnnualSubscriptionPlan, tierIdFromSubscriptionPlan } from "@/lib/billing/plan-ids"

describe("plan ids", () => {
  it("maps annual checkout plans back to tiers", () => {
    expect(checkoutPlanId("medium", "year")).toBe("medium_annual")
    expect(tierIdFromSubscriptionPlan("medium_annual")).toBe("medium")
    expect(isAnnualSubscriptionPlan("medium_annual")).toBe(true)
    expect(isAnnualSubscriptionPlan("medium")).toBe(false)
  })
})