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