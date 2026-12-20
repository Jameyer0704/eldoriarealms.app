import { describe, expect, it } from "vitest"
import { isAffiliateCode } from "@/lib/affiliates/code"
import { decideSpendBreaker, usdToMicrocents } from "@/lib/billing/spend-breaker-math"
import {
  INVITE_CARD_BODY,
  INVITE_CARD_TITLE,
  INVITE_SHARE_TEXT,
  PLAYER_INVITE_COOKIE,
  decidePlayerReferralGrant,
  pendingBillingEventId,
  referrerIdFromType,
  rewardBillingEventType,
  rewardedBillingEventId,
} from "@/lib/growth/player-referral-math"
import { signPlayerInviteCode, verifyPlayerInviteCode } from "@/lib/growth/player-referral-crypto"

const pepper = "test-pepper"

describe("player invite codes", () => {
  it("round-trips a user id and is not an affiliate code", () => {
    const code = signPlayerInviteCode("user_123", pepper)
    expect(code.startsWith("pi_")).toBe(true)
    expect(code).toContain("~")
    expect(isAffiliateCode(code)).toBe(false)
    expect(verifyPlayerInviteCode(code, pepper)).toBe("user_123")
    expect(verifyPlayerInviteCode(code, "other")).toBeNull()
    expect(verifyPlayerInviteCode(code.slice(0, -1) + "x", pepper)).toBeNull()
  })

  it("rejects an empty id and a different user pasted into the body", () => {
    expect(() => signPlayerInviteCode("", pepper)).toThrow()
    expect(() => signPlayerInviteCode("x".repeat(129), pepper)).toThrow()
    const code = signPlayerInviteCode("user_123", pepper)
    const [body, sig] = code.slice(3).split("~")
    const swapped = `pi_${Buffer.from("user_999", "utf8").toString("base64url")}~${sig}`
    expect(body.length).toBeGreaterThan(0)
    expect(verifyPlayerInviteCode(swapped, pepper)).toBeNull()
  })
})

describe("decidePlayerReferralGrant", () => {
  const row = {
    referrerId: "ref",
    referredId: "new",
    referrerEmail: "a@gmail.com",
    referredEmail: "b@example.com",
    rewardedThisMonth: 0,
    alreadyRewarded: false,
  }

  it("grants 5 when the month is open", () => {
    expect(decidePlayerReferralGrant(row)).toEqual({ grantTurns: 5, reason: "granted" })
  })

  it("blocks self by id and by normalized email", () => {
    expect(decidePlayerReferralGrant({ ...row, referredId: "ref" }).reason).toBe("self")
    expect(decidePlayerReferralGrant({ ...row, referredEmail: "a+tag@gmail.com" }).reason).toBe("self")
  })

  it("is idempotent and hard-caps the month at 3", () => {
    expect(decidePlayerReferralGrant({ ...row, alreadyRewarded: true })).toEqual({ grantTurns: 0, reason: "duplicate" })
    expect(decidePlayerReferralGrant({ ...row, rewardedThisMonth: 3 })).toEqual({ grantTurns: 0, reason: "capped" })
    expect(decidePlayerReferralGrant({ ...row, rewardedThisMonth: 2 }).reason).toBe("granted")
  })

  it("checks self before the cap", () => {
    expect(
      decidePlayerReferralGrant({ ...row, referredId: "ref", rewardedThisMonth: 9, alreadyRewarded: true }).reason,
    ).toBe("self")
  })
})

describe("player referral copy and the free-pool breaker", () => {
  it("stays PG-13 and names no cash", () => {
    const blob = [INVITE_CARD_TITLE, INVITE_CARD_BODY, INVITE_SHARE_TEXT].join("\n")
    expect(blob).not.toMatch(/mature|nsfw|21\+|commission|payout|cash|\$\d/i)
    expect(INVITE_CARD_TITLE).toBe("Invite a friend (+5 turns)")
    expect(PLAYER_INVITE_COOKIE).toBe("eld_play_invite")
    expect(PLAYER_INVITE_COOKIE).not.toBe("eld_ref")
  })

  it("encodes the ledger ids the billing_events table can store", () => {
    expect(pendingBillingEventId("new")).toBe("player-invite-pending:new")
    expect(rewardedBillingEventId("new")).toBe("player-invite-rewarded:new")
    expect(referrerIdFromType(rewardBillingEventType("ref"))).toBe("ref")
    expect(referrerIdFromType("stripe.invoice.paid")).toBeNull()
  })

  it("does not let bonus turns skip the free-pool breaker", () => {
    const decision = decideSpendBreaker({
      globalMicrocents: 0,
      freeMicrocents: usdToMicrocents(5),
      globalCapMicrocents: usdToMicrocents(25),
      freeCapMicrocents: usdToMicrocents(5),
      exemptFromFreePool: false,
      inFlightFollowUp: false,
    })
    expect(decision.code).toBe("AI_SPEND_BREAKER_FREE")
    expect(decision.allowed).toBe(false)
  })
})