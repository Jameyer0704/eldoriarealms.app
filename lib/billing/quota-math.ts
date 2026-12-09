import { monthStartUtc, type Tier } from "./plans"

/** Quota units charged for each metered AI surface. Media costs more than text. */
export const QUOTA_UNIT_COST = {
  turn: 1,
  image: 2,
  tts: 2,
} as const

export type QuotaKind = keyof typeof QUOTA_UNIT_COST

/** Start of the current UTC day (free-tier window). */
export function dayStartUtc(now: Date = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
}

/**
 * Free accounts refill every UTC day so a visitor can start a session and come
 * back tomorrow. Paid allowances are monthly.
 */
export function quotaWindowStart(tier: Tier, now: Date = new Date()): Date {
  return tier === "free" ? dayStartUtc(now) : monthStartUtc(now)
}

export function quotaWindow(tier: Tier): "day" | "month" {
  return tier === "free" ? "day" : "month"
}

/**
 * Included allowance is spent first. Banked pack turns cover only the
 * shortfall, so a pack is what lets someone finish the night they are in.
 */
export function quotaDecision(input: {
  used: number
  limit: number
  credits: number
  cost: number
}): { allowed: boolean; creditSpend: number } {
  const cost = input.cost > 0 ? input.cost : 1
  if (!Number.isFinite(input.limit)) {
    return { allowed: true, creditSpend: 0 }
  }
  const includedLeft = Math.max(0, input.limit - Math.max(0, input.used))
  const creditSpend = Math.max(0, cost - includedLeft)
  const credits = Math.max(0, input.credits)
  if (credits < creditSpend) return { allowed: false, creditSpend: 0 }
  return { allowed: true, creditSpend }
}
