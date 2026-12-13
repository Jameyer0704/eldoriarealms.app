import { describe, expect, it } from "vitest"
import { toAffiliateDashboard } from "@/lib/affiliates/queries"

describe("affiliate dashboard DTO", () => {
  it("has no email and ties the 25% row to the sum of players", () => {
    const dash = toAffiliateDashboard({
      code: "ada",
      tier: "standard",
      status: "active",
      origin: "https://eldoria.example",
      w9Status: "received",
      payoutMethod: "paypal",
      clicks: 3,
      referrals: [
        {
          id: "r1",
          referredUserId: "user-1",
          status: "active",
          campaign: "tiktok-bio",
          revoked: false,
          paid: true,
        },
      ],
      statements: [
        {
          yearMonth: "2026-01",
          status: "payable",
          lines: [
            {
              referredUserId: "user-1",
              grossExTaxCents: 4500,
              stripeFeeCents: 161,
              refundCents: 0,
              disputeCents: 0,
              disputeFeeCents: 0,
              aiCostAppliedCents: 420,
              netProfitCents: 3919,
              commissionCents: 979,
              carryForwardOutCents: 0,
              freeTierCapApplied: false,
              payoutId: null,
              statementStatus: "payable",
            },
          ],
        },
      ],
      payouts: [],
      reservedOrPaidCents: 0,
      commissionRateBps: 2500,
      pepper: "test-pepper",
    })
    expect(JSON.stringify(dash)).not.toMatch(/@|user-1|mature/i)
    expect(dash.referralPath).toBe("https://eldoria.example/r/ada")
    expect(dash.months[0].commissionCents).toBe(979)
    expect(dash.months[0].commissionCents).toBe(
      dash.months[0].players.reduce((sum, p) => sum + p.commissionCents, 0),
    )
    expect(dash.payableCents).toBe(979)
    expect(dash.months[0].players[0].label).toMatch(/^Player · [0-9a-f]{4}$/)
  })
})