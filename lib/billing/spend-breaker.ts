import "server-only"
import { sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { logger } from "@/lib/logger"
import { microcentsToCents } from "@/lib/billing/ai-cost-rates"
import { dayStartUtc } from "@/lib/billing/quota-math"
import type { Tier } from "@/lib/billing/plans"
import {
  decideSpendBreaker,
  DEFAULT_FREE_DAILY_CAP_USD,
  DEFAULT_GLOBAL_DAILY_CAP_USD,
  parseUsdCap,
  type SpendBreakerDecision,
  usdToMicrocents,
} from "@/lib/billing/spend-breaker-math"

export {
  SPEND_BREAKER_FREE_MESSAGE,
  SPEND_BREAKER_GLOBAL_MESSAGE,
  type SpendBreakerCode,
} from "@/lib/billing/spend-breaker-math"

const FRESH_MS = 60_000
const ERROR_MS = 15_000

interface SpendCache {
  dayKey: string
  fetchedAt: number
  globalMicrocents: number
  freeMicrocents: number
  failed: boolean
}

let cache: SpendCache | null = null

export function resetSpendBreakerForTests(): void {
  cache = null
}

function globalCapMicrocents(): number {
  return usdToMicrocents(
    parseUsdCap(process.env.AI_DAILY_SPEND_CAP_USD, DEFAULT_GLOBAL_DAILY_CAP_USD),
  )
}

function freeCapMicrocents(): number {
  return usdToMicrocents(
    parseUsdCap(process.env.AI_FREE_TIER_DAILY_CAP_USD, DEFAULT_FREE_DAILY_CAP_USD),
  )
}

async function loadSpendSnapshot(now: Date): Promise<SpendCache> {
  const dayStart = dayStartUtc(now)
  const dayKey = dayStart.toISOString().slice(0, 10)
  const nowMs = now.getTime()

  if (cache && cache.dayKey === dayKey) {
    const age = nowMs - cache.fetchedAt
    if (cache.failed && age < ERROR_MS) return cache
    if (!cache.failed && age < FRESH_MS) return cache
  }

  try {
    const result = await db.execute(sql`
      SELECT
        coalesce(sum(a.estimated_cost_microcents), 0)::bigint AS global_microcents,
        coalesce(sum(a.estimated_cost_microcents) FILTER (
          WHERE a.user_id IS NULL
             OR NOT EXISTS (
               SELECT 1 FROM subscription s
               WHERE s."referenceId" = a.user_id
                 AND s.status IN ('active', 'trialing')
             )
        ), 0)::bigint AS free_microcents
      FROM ai_audit_log a
      WHERE a.created_at >= ${dayStart}
    `)
    const row = result.rows[0] as
      | { global_microcents?: unknown; free_microcents?: unknown }
      | undefined
    const globalMicrocents = Number(row?.global_microcents ?? 0)
    const freeMicrocents = Number(row?.free_microcents ?? 0)
    cache = {
      dayKey,
      fetchedAt: nowMs,
      globalMicrocents: Number.isFinite(globalMicrocents) ? globalMicrocents : 0,
      freeMicrocents: Number.isFinite(freeMicrocents) ? freeMicrocents : 0,
      failed: false,
    }
    return cache
  } catch (err) {
    logger.error("spend_breaker_query_failed", { err: String(err) })
    cache = {
      dayKey,
      fetchedAt: nowMs,
      globalMicrocents: 0,
      freeMicrocents: 0,
      failed: true,
    }
    return cache
  }
}

export interface DailySpendView {
  unavailable: boolean
  globalCents: number
  globalCapCents: number
  freeCents: number
  freeCapCents: number
  globalTripped: boolean
  freeTripped: boolean
}

export async function loadDailySpendView(now = new Date()): Promise<DailySpendView> {
  const snap = await loadSpendSnapshot(now)
  if (snap.failed) {
    return {
      unavailable: true,
      globalCents: 0,
      globalCapCents: 0,
      freeCents: 0,
      freeCapCents: 0,
      globalTripped: false,
      freeTripped: false,
    }
  }

  const globalCap = globalCapMicrocents()
  const freeCap = freeCapMicrocents()

  return {
    unavailable: false,
    globalCents: microcentsToCents(snap.globalMicrocents),
    globalCapCents: microcentsToCents(globalCap),
    freeCents: microcentsToCents(snap.freeMicrocents),
    freeCapCents: microcentsToCents(freeCap),
    globalTripped: snap.globalMicrocents >= globalCap,
    freeTripped: snap.freeMicrocents >= freeCap,
  }
}

export async function evaluateSpendBreaker(input: {
  tier: Tier
  inFlightFollowUp?: boolean
  exemptFromFreePool?: boolean
  now?: Date
}): Promise<SpendBreakerDecision> {
  const now = input.now ?? new Date()
  const snap = await loadSpendSnapshot(now)

  if (snap.failed) {
    return { allowed: true, scope: "open", code: null, playerMessage: null }
  }

  const exemptFromFreePool = input.exemptFromFreePool ?? input.tier !== "free"

  return decideSpendBreaker({
    globalMicrocents: snap.globalMicrocents,
    freeMicrocents: snap.freeMicrocents,
    globalCapMicrocents: globalCapMicrocents(),
    freeCapMicrocents: freeCapMicrocents(),
    exemptFromFreePool,
    inFlightFollowUp: input.inFlightFollowUp ?? false,
  })
}