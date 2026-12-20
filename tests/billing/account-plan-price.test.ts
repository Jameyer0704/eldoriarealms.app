import { describe, expect, it } from "vitest"
import { accountPlanPriceLabel } from "@/lib/billing/account-plan-price"

describe("account plan price label", () => {
  it("shows the monthly price for monthly plans", () => {
    expect(
      accountPlanPriceLabel({
        priceUsd: 19.99,
        annualPriceUsd: 199.9,
        interval: "month",
      }),
    ).toBe("$19.99/month")
  })

  it("shows the real annual price per year for annual plans", () => {
    expect(
      accountPlanPriceLabel({
        priceUsd: 19.99,
        annualPriceUsd: 199.9,
        interval: "year",
      }),
    ).toBe("$199.90/year")
  })
})
