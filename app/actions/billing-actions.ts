"use server"

import { getUserId, isGuest } from "@/lib/auth"
import { checkAiQuota } from "@/lib/billing/quota"

export interface QuotaView {
  tier: string
  /** Included units used this window, capped at the allowance for the meter. */
  used: number
  /** null = unlimited */
  limit: number | null
  /** Banked turn-pack units. */
  credits: number
  /** Free refills daily. Paid refills monthly. */
  window: "day" | "month"
  /** 0..100; 100 when unlimited is treated as 0 (no bar). */
  pct: number
  /** Show the upgrade nudge at 80%+ of a finite limit. */
  nearLimit: boolean
}

/** Current AI-turn quota for the signed-in user (or guest), for the HUD meter. */
export async function getMyQuota(): Promise<QuotaView> {
  const userId = await getUserId()
  const quota = await checkAiQuota(userId, { failOpen: await isGuest() })
  const limit = Number.isFinite(quota.limit) ? quota.limit : null
  const includedUsed = limit !== null ? Math.min(quota.used, limit) : quota.used
  const pct = limit && limit > 0 ? Math.min(100, Math.round((includedUsed / limit) * 100)) : 0
  return {
    tier: quota.tier,
    used: includedUsed,
    limit,
    credits: quota.credits,
    window: quota.window,
    pct,
    nearLimit: limit !== null && pct >= 80,
  }
}
