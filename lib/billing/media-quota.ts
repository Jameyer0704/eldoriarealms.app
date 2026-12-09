import "server-only"
import { and, eq, gte } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { aiAuditLog } from "@/lib/db/schema"
import { getUserTier } from "@/lib/billing/quota"
import { monthStartUtc } from "@/lib/billing/plans"
import { tierLimits } from "@/lib/billing/tier-limits"
import type { Tier } from "@/lib/billing/plans"

export type MediaKind = "image" | "portrait"

async function countMediaSince(userId: string, kind: MediaKind, since: Date): Promise<number> {
  const rows = await db
    .select({ id: aiAuditLog.id })
    .from(aiAuditLog)
    .where(and(eq(aiAuditLog.user_id, userId), eq(aiAuditLog.kind, kind), gte(aiAuditLog.created_at, since)))
  return rows.length
}

export async function mediaAllowance(
  userId: string,
  kind: MediaKind,
  tierOverride?: Tier,
): Promise<{ allowed: boolean; used: number; limit: number; tier: Tier }> {
  const tier = tierOverride ?? (await getUserTier(userId))
  const limits = tierLimits(tier)
  const since = tier === "free" ? new Date(Date.now() - 86_400_000) : monthStartUtc()
  const limit =
    kind === "image" ? limits.sceneImagesPerMonth : limits.portraitsPerMonth
  const used = await countMediaSince(userId, kind, since)
  return { allowed: limit > 0 && used < limit, used, limit, tier }
}