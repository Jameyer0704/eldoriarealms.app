import "server-only"
import { and, eq, gte, inArray, sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { aiAuditLog, billingRevenueLedger, user } from "@/lib/db/schema"
import { logger } from "@/lib/logger"
import {
  foldServerFunnel,
  FUNNEL_WINDOW_DAYS,
  type FunnelStage,
  type FunnelUserFacts,
} from "@/lib/growth/funnel-math"

const EMPTY_STAGES = (): FunnelStage[] =>
  foldServerFunnel([], new Date())

export async function loadFunnelStages(now = new Date()): Promise<FunnelStage[]> {
  const windowStart = new Date(now.getTime() - FUNNEL_WINDOW_DAYS * 24 * 60 * 60 * 1000)

  try {
    const cohortRows = await db
      .select({
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
      })
      .from(user)
      .where(gte(user.createdAt, windowStart))

    const ids = cohortRows.map((r) => r.id)
    if (ids.length === 0) {
      return foldServerFunnel([], windowStart)
    }

    const turnRows = await db
      .select({
        userId: aiAuditLog.user_id,
        turns: sql<number>`count(*)::int`,
      })
      .from(aiAuditLog)
      .where(
        and(
          eq(aiAuditLog.kind, "turn"),
          inArray(aiAuditLog.user_id, ids),
        ),
      )
      .groupBy(aiAuditLog.user_id)

    const turnByUser = new Map<string, number>()
    for (const row of turnRows) {
      if (row.userId) turnByUser.set(row.userId, row.turns ?? 0)
    }

    const paidRows = await db
      .selectDistinct({ userId: billingRevenueLedger.userId })
      .from(billingRevenueLedger)
      .where(
        and(
          eq(billingRevenueLedger.eventType, "charge"),
          inArray(billingRevenueLedger.userId, ids),
        ),
      )

    const paidSet = new Set(paidRows.map((r) => r.userId).filter(Boolean) as string[])

    const facts: FunnelUserFacts[] = cohortRows.map((row) => ({
      anonymous: row.email.endsWith("@anonymous.eldoria"),
      createdAt: row.createdAt,
      turnCount: turnByUser.get(row.id) ?? 0,
      paid: paidSet.has(row.id),
    }))

    return foldServerFunnel(facts, windowStart)
  } catch (err) {
    logger.error("funnel_query_failed", { err: String(err) })
    return EMPTY_STAGES()
  }
}