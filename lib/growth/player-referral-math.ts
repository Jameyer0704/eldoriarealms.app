import { createHmac, timingSafeEqual } from "node:crypto"
import { normalizeEmail } from "@/lib/affiliates/email"

export const PLAYER_REFERRAL_BONUS_TURNS = 5
export const PLAYER_REFERRAL_MONTHLY_CAP = 3
export const PLAYER_INVITE_COOKIE = "eld_play_invite"
export const PLAYER_INVITE_MAX_AGE_SECONDS = 14 * 24 * 60 * 60

export const INVITE_CARD_TITLE = "Invite a friend (+5 turns)"
export const INVITE_CARD_BODY =
  "When a friend signs up and finishes their first turn, you each get 5 bonus turns. Up to 3 friends each month."
export const INVITE_SHARE_TEXT =
  "Play Eldoria with me. We both get 5 bonus turns when you finish your first turn."

export function pendingBillingEventId(referredUserId: string): string {
  return `player-invite-pending:${referredUserId}`
}

export function rewardedBillingEventId(referredUserId: string): string {
  return `player-invite-rewarded:${referredUserId}`
}

export function pendingBillingEventType(referrerUserId: string): string {
  return `player_invite_pending:${referrerUserId}`
}

export function rewardBillingEventType(referrerUserId: string): string {
  return `player_invite_reward:${referrerUserId}`
}

export function referrerIdFromType(type: string): string | null {
  for (const prefix of ["player_invite_pending:", "player_invite_reward:"] as const) {
    if (type.startsWith(prefix)) {
      const id = type.slice(prefix.length)
      if (id && id.length <= 128) return id
    }
  }
  return null
}

function inviteSignature(userId: string, pepper: string): string {
  return createHmac("sha256", pepper).update(`player-invite.v1.${userId}`).digest().subarray(0, 12).toString("base64url")
}

export function signPlayerInviteCode(userId: string, pepper: string): string {
  if (!userId || userId.length > 128) {
    throw new Error("invalid_user_id")
  }
  const body = Buffer.from(userId, "utf8").toString("base64url")
  const sig = inviteSignature(userId, pepper)
  return `pi_${body}~${sig}`
}

export function verifyPlayerInviteCode(code: string, pepper: string): string | null {
  try {
    if (!code.startsWith("pi_")) return null
    const rest = code.slice(3)
    const tilde = rest.indexOf("~")
    if (tilde < 0) return null
    const body = rest.slice(0, tilde)
    const sig = rest.slice(tilde + 1)
    if (!body || !sig || rest.indexOf("~", tilde + 1) >= 0) return null
    const userId = Buffer.from(body, "base64url").toString("utf8")
    if (!userId || userId.length > 128) return null
    const expected = inviteSignature(userId, pepper)
    const a = Buffer.from(sig, "utf8")
    const b = Buffer.from(expected, "utf8")
    if (a.length !== b.length) return null
    if (!timingSafeEqual(a, b)) return null
    return userId
  } catch {
    return null
  }
}

export function decidePlayerReferralGrant(input: {
  referrerId: string
  referredId: string
  referrerEmail: string
  referredEmail: string
  rewardedThisMonth: number
  alreadyRewarded: boolean
}): { grantTurns: number; reason: "granted" | "self" | "duplicate" | "capped" } {
  if (
    input.referrerId === input.referredId ||
    normalizeEmail(input.referrerEmail) === normalizeEmail(input.referredEmail)
  ) {
    return { grantTurns: 0, reason: "self" }
  }
  if (input.alreadyRewarded) {
    return { grantTurns: 0, reason: "duplicate" }
  }
  if (input.rewardedThisMonth >= PLAYER_REFERRAL_MONTHLY_CAP) {
    return { grantTurns: 0, reason: "capped" }
  }
  return { grantTurns: PLAYER_REFERRAL_BONUS_TURNS, reason: "granted" }
}