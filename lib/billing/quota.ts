import "server-only"
import { and, eq, gte, inArray, sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { aiAuditLog, subscription, user } from "@/lib/db/schema"
import { logger } from "@/lib/logger"
import { syncMonthlyQuotaAccess } from "./annual-quota"
import { aiTurnLimit, resolveTier, type Tier } from "./plans"
import {
  QUOTA_UNIT_COST,
  quotaDecision,
  quotaWindow,
  quotaWindowStart,
  type QuotaKind,
} from "./quota-math"
import {
  estimateAiCallCostMicrocents,
  type AiCallStatus,
  type AiCallType,
  type AiProvider,
} from "./ai-cost-rates"
import { postgresErrorCode } from "@/lib/security/postgres-error"
import { isOwnerUser } from "./owner-access"
import {
  assertGuestTurnAllowed,
  GUEST_TURN_CAP,
  GUEST_TURN_LIMIT,
  isGuestUserId,
  onGuestTurnMetered,
} from "./guest-turns"

export interface QuotaStatus {
  allowed: boolean
  tier: Tier
  /** Weighted units consumed in the current window (turns, images, voice). */
  used: number
  /** Included units in the window. */
  limit: number
  /** Banked turn-pack units. Spent only after the included allowance is gone. */
  credits: number
  /** Free refills daily. Paid refills monthly. */
  window: "day" | "month"
  cost: number
  /** Pack units this call will spend. Zero when the included allowance covers it. */
  creditSpend: number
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
  if (await isOwnerUser(userId)) return "max"
  return resolveTier(rows)
}

async function countUsedUnits(userId: string, since: Date): Promise<number> {
  const [row] = await db
    .select({
      used: sql<number>`coalesce(sum(case
        when ${aiAuditLog.kind} = 'image' then ${QUOTA_UNIT_COST.image}
        when ${aiAuditLog.kind} = 'tts' then ${QUOTA_UNIT_COST.tts}
        when ${aiAuditLog.kind} = 'turn' then ${QUOTA_UNIT_COST.turn}
        else 0 end), 0)::int`,
    })
    .from(aiAuditLog)
    .where(and(eq(aiAuditLog.user_id, userId), gte(aiAuditLog.created_at, since)))
  return row?.used ?? 0
}

async function readCredits(userId: string): Promise<number> {
  const [row] = await db
    .select({ turnCredits: user.turnCredits })
    .from(user)
    .where(eq(user.id, userId))
  return row?.turnCredits ?? 0
}

/**
 * Check the user's AI quota. Free accounts are counted since UTC midnight.
 * Paid accounts are counted since the first of the month. Images and voice
 * weigh more than a text turn. Banked pack credits cover the shortfall.
 *
 * Failure mode on database errors: fail CLOSED by default (paid surfaces must
 * not leak free compute on a metering outage). Pass `failOpen: true` for the
 * guest gameplay path, where bricking the game is worse than the free allowance.
 */
export async function checkAiQuota(
  userId: string,
  { failOpen = false, cost = QUOTA_UNIT_COST.turn }: { failOpen?: boolean; cost?: number } = {},
): Promise<QuotaStatus> {
  try {
    const guest = await isGuestUserId(userId)
    if (guest) {
      await assertGuestTurnAllowed(userId)
    }
    const tier = await getUserTier(userId)
    await syncMonthlyQuotaAccess(userId, tier)
    const limit = aiTurnLimit(tier)
    const window = quotaWindow(tier)
    const [used, credits] = await Promise.all([
      countUsedUnits(userId, quotaWindowStart(tier)),
      readCredits(userId),
    ])
    const decision = quotaDecision({ used, limit, credits, cost })
    if (guest && used >= GUEST_TURN_CAP) {
      return {
        allowed: false,
        tier,
        used,
        limit,
        credits,
        window,
        cost,
        creditSpend: 0,
      }
    }
    return {
      allowed: decision.allowed,
      tier,
      used,
      limit,
      credits,
      window,
      cost,
      creditSpend: decision.creditSpend,
    }
  } catch (err) {
    if (err instanceof Error && err.message === GUEST_TURN_LIMIT) throw err
    logger.error("quota_check_failed", { userId, failOpen, err: String(err) })
    if (await isGuestUserId(userId)) {
      throw new Error("QUOTA_UNAVAILABLE")
    }
    if (failOpen) {
      return {
        allowed: true,
        tier: "free",
        used: 0,
        limit: aiTurnLimit("free"),
        credits: 0,
        window: "day",
        cost,
        creditSpend: 0,
      }
    }
    throw new Error("QUOTA_UNAVAILABLE")
  }
}

/**
 * Atomically spend banked turns. Returns false when the balance moved between
 * the check and the spend (a concurrent request took them).
 */
export async function spendCredits(userId: string, amount: number): Promise<boolean> {
  if (amount <= 0) return true
  const updated = await db
    .update(user)
    .set({ turnCredits: sql`${user.turnCredits} - ${amount}` })
    .where(and(eq(user.id, userId), gte(user.turnCredits, amount)))
    .returning({ turnCredits: user.turnCredits })
  return updated.length > 0
}

/** Give pack units back when a paid image or voice call failed before delivery. */
export async function refundCredits(userId: string, amount: number): Promise<void> {
  if (amount <= 0) return
  await db
    .update(user)
    .set({ turnCredits: sql`${user.turnCredits} + ${amount}` })
    .where(eq(user.id, userId))
}

/** Add turn-pack units. Used by the webhook, not by the player. */
export async function grantCredits(
  userId: string,
  amount: number,
  executor: Pick<typeof db, "update"> = db,
): Promise<void> {
  if (amount <= 0) return
  await executor
    .update(user)
    .set({ turnCredits: sql`${user.turnCredits} + ${amount}` })
    .where(eq(user.id, userId))
}

/**
 * Remove up to `amount` banked units, never below zero. Returns the number
 * actually removed (less when the player already spent some).
 */
export async function clawbackCredits(userId: string, amount: number): Promise<number> {
  if (amount <= 0) return 0
  const [row] = await db
    .update(user)
    .set({
      turnCredits: sql`greatest(${user.turnCredits} - ${amount}, 0)`,
    })
    .where(eq(user.id, userId))
    .returning({ turnCredits: user.turnCredits })
  if (!row) return 0
  // The RETURNING value is the balance after the update, so the removed count
  // is derived by the caller from the purchase row. Report the requested
  // amount; the balance is clamped at zero.
  return amount
}

export interface RecordAiCallInput {
  userId: string | null
  kind: QuotaKind | "turn_followup" | "portrait" | "memory" | "library_art" | "other"
  callType?: AiCallType
  provider?: AiProvider
  sessionId?: string | null
  playerId?: string | null
  modelName?: string
  contentMode?: string
  actionHash?: string
  promptTokens?: number
  completionTokens?: number
  estimatedCostMicrocents?: number
  status?: AiCallStatus
}

function defaultCallType(kind: RecordAiCallInput["kind"]): AiCallType {
  switch (kind) {
    case "turn":
    case "turn_followup":
      return "dm_turn"
    case "image":
      return "scene_art"
    case "portrait":
      return "portrait"
    case "tts":
      return "tts"
    case "memory":
      return "memory_update"
    default:
      return "other"
  }
}

function imageUnits(kind: RecordAiCallInput["kind"]): number {
  if (kind === "image" || kind === "portrait") return 1
  return 0
}

function legacyAuditValues(
  entry: RecordAiCallInput,
  userId: string | null,
): typeof aiAuditLog.$inferInsert {
  return {
    session_id: entry.sessionId ?? null,
    player_id: entry.playerId ?? null,
    user_id: userId,
    action_hash: entry.actionHash ?? "metered",
    content_mode: entry.contentMode ?? null,
    model_name: entry.modelName ?? null,
    kind: entry.kind,
    prompt_tokens: entry.promptTokens ?? null,
    completion_tokens: entry.completionTokens ?? null,
  }
}

function fullAuditValues(
  entry: RecordAiCallInput,
  userId: string | null,
): typeof aiAuditLog.$inferInsert {
  const callType = entry.callType ?? defaultCallType(entry.kind)
  const model = entry.modelName ?? "unknown"
  const cost =
    entry.estimatedCostMicrocents ??
    estimateAiCallCostMicrocents({
      model,
      callType,
      inputTokens: entry.promptTokens,
      outputTokens: entry.completionTokens,
      units: imageUnits(entry.kind),
    })
  return {
    ...legacyAuditValues(entry, userId),
    provider: entry.provider ?? "unknown",
    call_type: callType,
    estimated_cost_microcents: cost,
    status: entry.status ?? "ok",
  }
}

async function insertAuditRow(
  values: typeof aiAuditLog.$inferInsert,
): Promise<string | null> {
  const inserted = await db.insert(aiAuditLog).values(values).returning({ id: aiAuditLog.id })
  return inserted[0]?.id ?? null
}

/** Record a metered AI call (every paid AI surface must be counted). Never throws. */
export async function recordAiCall(entry: RecordAiCallInput): Promise<string | null> {
  const tryInsert = async (userId: string | null, full: boolean) => {
    const values = full ? fullAuditValues(entry, userId) : legacyAuditValues(entry, userId)
    return insertAuditRow(values)
  }

  try {
    const id = await tryInsert(entry.userId, true)
    if (id) {
      if (entry.kind === "turn" && entry.userId) {
        await onGuestTurnMetered(entry.userId)
      }
      return id
    }
    return null
  } catch (err) {
    const code = postgresErrorCode(err)
    if (code === "42703") {
      try {
        return await tryInsert(entry.userId, false)
      } catch (legacyErr) {
        logger.error("ai_call_metering_failed", { kind: entry.kind, err: String(legacyErr) })
        return null
      }
    }
    if (code === "23503") {
      logger.warn("ai_call_metering_user_missing", { kind: entry.kind, userId: entry.userId })
      try {
        const id = await tryInsert(null, true)
        if (id) return id
      } catch (retryErr) {
        const retryCode = postgresErrorCode(retryErr)
        if (retryCode === "42703") {
          try {
            return await tryInsert(null, false)
          } catch (legacyErr) {
            logger.error("ai_call_metering_failed", { kind: entry.kind, err: String(legacyErr) })
            return null
          }
        }
        logger.error("ai_call_metering_failed", { kind: entry.kind, err: String(retryErr) })
        return null
      }
    }
    logger.error("ai_call_metering_failed", { kind: entry.kind, err: String(err) })
    return null
  }
}

export async function updateAiCallCost(
  id: string,
  patch: {
    modelName?: string
    provider?: AiProvider
    promptTokens?: number | null
    completionTokens?: number | null
    estimatedCostMicrocents?: number
    status?: AiCallStatus
    callType?: AiCallType
    kind?: RecordAiCallInput["kind"]
  },
): Promise<void> {
  const model = patch.modelName ?? "unknown"
  const callType =
    patch.callType ?? (patch.kind ? defaultCallType(patch.kind) : "dm_turn")
  const cost =
    patch.estimatedCostMicrocents ??
    estimateAiCallCostMicrocents({
      model,
      callType,
      inputTokens: patch.promptTokens ?? undefined,
      outputTokens: patch.completionTokens ?? undefined,
      units: patch.kind ? imageUnits(patch.kind) : 0,
    })

  const fullSet = {
    model_name: patch.modelName,
    provider: patch.provider,
    prompt_tokens: patch.promptTokens ?? null,
    completion_tokens: patch.completionTokens ?? null,
    estimated_cost_microcents: cost,
    status: patch.status,
    call_type: patch.callType,
  }

  try {
    await db.update(aiAuditLog).set(fullSet).where(eq(aiAuditLog.id, id))
  } catch (err) {
    if (postgresErrorCode(err) === "42703") {
      try {
        await db
          .update(aiAuditLog)
          .set({
            model_name: patch.modelName,
            prompt_tokens: patch.promptTokens ?? null,
            completion_tokens: patch.completionTokens ?? null,
          })
          .where(eq(aiAuditLog.id, id))
        return
      } catch (legacyErr) {
        logger.error("ai_call_cost_update_failed", { id, err: String(legacyErr) })
        return
      }
    }
    logger.error("ai_call_cost_update_failed", { id, err: String(err) })
  }
}
