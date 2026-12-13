import { describe, expect, it } from "vitest"
import { estimateStripeFeeCents } from "@/lib/billing/net-profit"
import {
  attributionExpiresAt,
  clawbackProfitCents,
  computeAffiliateMonthStatement,
  computeWithdrawableBalanceCents,
  evaluateReferralFraud,
  holdbackEligibleAt,
  promoteStatementStatus,
} from "@/lib/affiliates/commission-engine"

const hero = {
  referredUserId: "user-hero",
  status: "active" as const,
  attributedAt: new Date("2026-01-02T00:00:00.000Z"),
  attributionExpiresAt: new Date("2027-01-02T00:00:00.000Z"),
  hasEverPaid: true,
  grossExTaxCents: 4500,
  stripeFeeCents: 161,
  refundCents: 0,
  disputeCents: 0,
  disputeFeeCents: 0,
  aiCostCents: 420,
  carryForwardInCents: 0,
  clawbackProfitCents: 0,
}

describe("25% net profit", () => {
  it("matches the Hero month worked example", () => {
    expect(estimateStripeFeeCents(4500)).toBe(161)
    const draft = computeAffiliateMonthStatement({
      yearMonth: "2026-01",
      commissionRateBps: 2500,
      users: [hero],
    })
    expect(draft.lines[0].netProfitCents).toBe(3919)
    expect(draft.commissionCents).toBe(979)
    expect(draft.lines[0].carryForwardOutCents).toBe(0)
  })

  it("floors per user and does not let a loss reduce another player's share", () => {
    const draft = computeAffiliateMonthStatement({
      yearMonth: "2026-01",
      commissionRateBps: 2500,
      users: [
        hero,
        {
          ...hero,
          referredUserId: "user-loss",
          grossExTaxCents: 0,
          stripeFeeCents: 0,
          aiCostCents: 0,
          refundCents: 4500,
          hasEverPaid: true,
        },
      ],
    })
    expect(draft.lines.find((l) => l.referredUserId === "user-hero")?.commissionCents).toBe(979)
    expect(draft.lines.find((l) => l.referredUserId === "user-loss")?.commissionCents).toBe(0)
    expect(draft.commissionCents).toBe(979)
  })

  it("adds a won dispute back because dispute cents are negative", () => {
    const draft = computeAffiliateMonthStatement({
      yearMonth: "2026-02",
      commissionRateBps: 2500,
      users: [{ ...hero, grossExTaxCents: 0, stripeFeeCents: 0, aiCostCents: 0, disputeCents: -4500 }],
    })
    expect(draft.lines[0].netProfitCents).toBe(4500)
    expect(draft.commissionCents).toBe(1125)
  })

  it("pays nothing on a 1-cent base", () => {
    const draft = computeAffiliateMonthStatement({
      yearMonth: "2026-01",
      commissionRateBps: 2500,
      users: [{ ...hero, grossExTaxCents: 1, stripeFeeCents: 0, aiCostCents: 0 }],
    })
    expect(draft.commissionCents).toBe(0)
  })
})

describe("free-tier $3 cap", () => {
  it("caps a never-paid player's AI deficit at 300 cents", () => {
    const draft = computeAffiliateMonthStatement({
      yearMonth: "2026-01",
      commissionRateBps: 2500,
      users: [
        {
          ...hero,
          referredUserId: "user-free",
          hasEverPaid: false,
          grossExTaxCents: 0,
          stripeFeeCents: 0,
          aiCostCents: 2000,
        },
      ],
    })
    const line = draft.lines[0]
    expect(line.freeTierCapApplied).toBe(true)
    expect(line.aiCostAppliedCents).toBe(300)
    expect(line.netProfitCents).toBe(-300)
    expect(line.commissionCents).toBe(0)
    expect(line.carryForwardOutCents).toBe(-300)
  })

  it("uses full AI cost once the player has ever paid", () => {
    const draft = computeAffiliateMonthStatement({
      yearMonth: "2026-02",
      commissionRateBps: 2500,
      users: [{ ...hero, hasEverPaid: true, aiCostCents: 2000, carryForwardInCents: -300 }],
    })
    expect(draft.lines[0].freeTierCapApplied).toBe(false)
    expect(draft.lines[0].aiCostAppliedCents).toBe(2000)
    expect(draft.lines[0].netProfitCents).toBe(2339)
    expect(draft.lines[0].commissionCents).toBe(509)
  })

  it("does not let free-player carry reduce a paying player's withdrawable balance", () => {
    const balance = computeWithdrawableBalanceCents({
      commissionRateBps: 2500,
      reservedOrPaidCents: 0,
      lines: [
        {
          referredUserId: "free",
          yearMonth: "2026-01",
          statementStatus: "payable",
          commissionCents: 0,
          carryForwardOutCents: -30000,
          payoutId: null,
        },
        {
          referredUserId: "hero",
          yearMonth: "2026-01",
          statementStatus: "payable",
          commissionCents: 979,
          carryForwardOutCents: 0,
          payoutId: null,
        },
      ],
    })
    expect(balance).toBe(979)
  })
})

describe("holdback", () => {
  it("opens 45 days after the last UTC day of the month", () => {
    expect(holdbackEligibleAt("2026-01").toISOString()).toBe("2026-03-17T00:00:00.000Z")
    expect(holdbackEligibleAt("2026-02").toISOString()).toBe("2026-04-14T00:00:00.000Z")
  })

  it("promotes pending to payable only after that instant", () => {
    const at = holdbackEligibleAt("2026-01")
    expect(promoteStatementStatus("pending", at, new Date(at.getTime() - 1))).toBe("pending")
    expect(promoteStatementStatus("pending", at, at)).toBe("payable")
    expect(promoteStatementStatus("paid", at, at)).toBe("paid")
    expect(promoteStatementStatus("clawed_back", at, at)).toBe("clawed_back")
  })
})

describe("refund clawback and carry", () => {
  it("carries a later refund against that player only", () => {
    const jan = computeAffiliateMonthStatement({
      yearMonth: "2026-01",
      commissionRateBps: 2500,
      users: [hero],
    })
    const feb = computeAffiliateMonthStatement({
      yearMonth: "2026-02",
      commissionRateBps: 2500,
      users: [
        {
          ...hero,
          grossExTaxCents: 0,
          stripeFeeCents: 0,
          aiCostCents: 100,
          refundCents: 4500,
          carryForwardInCents: jan.lines[0].carryForwardOutCents,
        },
      ],
    })
    expect(feb.lines[0].netProfitCents).toBe(-4600)
    expect(feb.lines[0].commissionCents).toBe(0)
    expect(feb.lines[0].carryForwardOutCents).toBe(-4600)
    const balance = computeWithdrawableBalanceCents({
      commissionRateBps: 2500,
      reservedOrPaidCents: 0,
      lines: [
        {
          referredUserId: "user-hero",
          yearMonth: "2026-01",
          statementStatus: "payable",
          commissionCents: jan.commissionCents,
          carryForwardOutCents: 0,
          payoutId: null,
        },
        {
          referredUserId: "user-hero",
          yearMonth: "2026-02",
          statementStatus: "pending",
          commissionCents: 0,
          carryForwardOutCents: -4600,
          payoutId: null,
        },
      ],
    })
    expect(balance).toBe(0)
  })

  it("subtracts payouts already reserved or paid", () => {
    const balance = computeWithdrawableBalanceCents({
      commissionRateBps: 2500,
      reservedOrPaidCents: 979,
      lines: [
        {
          referredUserId: "user-hero",
          yearMonth: "2026-01",
          statementStatus: "payable",
          commissionCents: 979,
          carryForwardOutCents: 0,
          payoutId: "pay-1",
        },
        {
          referredUserId: "user-hero",
          yearMonth: "2026-03",
          statementStatus: "payable",
          commissionCents: 979,
          carryForwardOutCents: 0,
          payoutId: null,
        },
      ],
    })
    expect(balance).toBe(979)
  })

  it("records a paid-month shortfall as negative profit cents", () => {
    expect(clawbackProfitCents(3919, 3919)).toBe(0)
    expect(clawbackProfitCents(3919, -581)).toBe(-4500)
  })
})

describe("term window", () => {
  it("uses a clawback-only line after the term when a refund arrives", () => {
    const draft = computeAffiliateMonthStatement({
      yearMonth: "2027-02",
      commissionRateBps: 2500,
      users: [
        {
          ...hero,
          attributionExpiresAt: new Date("2027-01-02T00:00:00.000Z"),
          grossExTaxCents: 4500,
          refundCents: 4500,
          aiCostCents: 400,
        },
      ],
    })
    expect(draft.lines[0].inclusion).toBe("clawback_only")
    expect(draft.lines[0].grossExTaxCents).toBe(0)
    expect(draft.lines[0].aiCostAppliedCents).toBe(0)
    expect(draft.lines[0].refundCents).toBe(4500)
  })

  it("keeps a null director term open", () => {
    expect(attributionExpiresAt(new Date("2026-01-15T12:00:00.000Z"), null)).toBeNull()
    expect(attributionExpiresAt(new Date("2026-01-15T12:00:00.000Z"), 12)?.toISOString()).toBe(
      "2027-01-15T12:00:00.000Z",
    )
  })
})

describe("self-referral", () => {
  const base = {
    affiliateUserId: "aff-user",
    referredUserId: "new-user",
    affiliateEmail: "Ada@Gmail.com",
    referredEmail: "player@example.com",
    signupIpHash: "ip-new",
    signupDeviceHash: "dev-new",
    affiliateIpHashes: ["ip-aff"],
    affiliateDeviceHashes: ["dev-aff"],
    recentSignupsOnCode: 0,
  }

  it("blocks the same user id", () => {
    expect(evaluateReferralFraud({ ...base, referredUserId: "aff-user" })).toEqual({
      ok: false,
      status: "revoked",
      reason: "self_user_id",
    })
  })

  it("blocks a normalized email match", () => {
    expect(evaluateReferralFraud({ ...base, referredEmail: "a.da+tag@googlemail.com" })).toEqual({
      ok: false,
      status: "revoked",
      reason: "self_email",
    })
  })

  it("blocks an IP hash overlap", () => {
    expect(evaluateReferralFraud({ ...base, signupIpHash: "ip-aff" })).toEqual({
      ok: false,
      status: "revoked",
      reason: "self_ip",
    })
  })

  it("blocks a device hash overlap", () => {
    expect(evaluateReferralFraud({ ...base, signupDeviceHash: "dev-aff" })).toEqual({
      ok: false,
      status: "revoked",
      reason: "self_device",
    })
  })

  it("flags the 8th signup in an hour without revoking", () => {
    expect(evaluateReferralFraud({ ...base, recentSignupsOnCode: 7 })).toEqual({ ok: true })
    expect(evaluateReferralFraud({ ...base, recentSignupsOnCode: 8 })).toEqual({
      ok: false,
      status: "flagged_fraud",
      reason: "velocity",
    })
  })

  it("lets a distinct player through", () => {
    expect(evaluateReferralFraud(base)).toEqual({ ok: true })
  })
})