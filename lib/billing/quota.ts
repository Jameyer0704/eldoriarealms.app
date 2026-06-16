import "server-only"
import { and, count, eq, gte, inArray } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { aiAuditLog, subscription } from "@/lib/db/schema"
import { logger } from "@/lib/logger"
import { aiTurnLimit, monthStartUtc, resolveTier, type Tier } from "./plans"

export interface QuotaStatus {
  allowed: boolean
  tier: Tier
  used: number
  /** Monthly limit; Infinity for unlimited. */
  limit: number
}

/** The user's active/trialing subscription row, if any (highest tier wins). */
export async function getActiveSubscription(userId: string) {
  const rows = await db
    .select()
    .from(subscription)
    .where(
      and(
        eq(subscription.referenceId, userId),
        inArray(subscription.status, ["active", "trialing"]),
      ),
    )
  if (rows.length === 0) return null
  const tier = resolveTier(rows)
  return rows.find((r) => r.plan === tier) ?? rows[0]
}

/** Effective subscription tier for a user ("free" when none active). */
export async function getUserTier(userId: string): Promise<Tier> {
  const rows = await db
    .select({ plan: subscription.plan, status: subscription.status })
    .from(subscription)
    .where(
      and(
        eq(subscription.referenceId, userId),
        inArray(subscription.status, ["active", "trialing"]),
      ),
    )
  return resolveTier(rows)
}

/**
 * Check the user's AI-turn quota for the current calendar month. Only DM turns
 * (kind='turn') count toward the limit; TTS/image calls are metered separately
 * but blocked once turns are exhausted.
 *
 * Failure mode on database errors: fail CLOSED by default (paid surfaces must
 * not leak free compute on a metering outage). Pass `failOpen: true` for the
 * free guest gameplay path, where bricking the game is worse than 25 turns.
 */
export async function checkAiQuota(
  userId: string,
  { failOpen = false }: { failOpen?: boolean } = {},
): Promise<QuotaStatus> {
  try {
    const tier = await getUserTier(userId)
    const limit = aiTurnLimit(tier)
    if (!Number.isFinite(limit)) {
      return { allowed: true, tier, used: 0, limit }
    }
    const [row] = await db
      .select({ used: count() })
      .from(aiAuditLog)
      .where(
        and(
          eq(aiAuditLog.user_id, userId),
          eq(aiAuditLog.kind, "turn"),
          gte(aiAuditLog.created_at, monthStartUtc()),
        ),
      )
    const used = row?.used ?? 0
    return { allowed: used < limit, tier, used, limit }
  } catch (err) {
    logger.error("quota_check_failed", { userId, failOpen, err: String(err) })
    if (failOpen) {
      return { allowed: true, tier: "free", used: 0, limit: aiTurnLimit("free") }
    }
    throw new Error("QUOTA_UNAVAILABLE")
  }
}

/** Record a metered AI call (every paid AI surface must be counted). */
export async function recordAiCall(entry: {
  userId: string
  kind: "turn" | "tts" | "image"
  sessionId?: string | null
  playerId?: string | null
  modelName?: string
  contentMode?: string
  actionHash?: string
}): Promise<void> {
  try {
    await db.insert(aiAuditLog).values({
      session_id: entry.sessionId ?? null,
      player_id: entry.playerId ?? null,
      user_id: entry.userId,
      action_hash: entry.actionHash ?? null,
      content_mode: entry.contentMode ?? null,
      model_name: entry.modelName ?? null,
      kind: entry.kind,
    })
  } catch (err) {
    // Metering must never take down the serving path; log loudly instead.
    logger.error("ai_call_metering_failed", { kind: entry.kind, err: String(err) })
  }
}
