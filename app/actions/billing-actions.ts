"use server"

import { getUserId, isGuest } from "@/lib/auth"
import { checkAiQuota } from "@/lib/billing/quota"

export interface QuotaView {
  tier: string
  used: number
  /** null = unlimited */
  limit: number | null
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
  const pct = limit && limit > 0 ? Math.min(100, Math.round((quota.used / limit) * 100)) : 0
  return {
    tier: quota.tier,
    used: quota.used,
    limit,
    pct,
    nearLimit: limit !== null && pct >= 80,
  }
}
