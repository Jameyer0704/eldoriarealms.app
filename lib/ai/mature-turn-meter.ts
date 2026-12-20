import "server-only"

import { gte, sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { explicitUsageDaily } from "@/lib/db/schema"
import {
  EMPTY_SITE_EXPLICIT_METRICS,
  EMPTY_TALE_BEAT_COUNTS,
  type SiteExplicitMetrics,
  type TaleBeatHeatCounts,
} from "@/lib/ai/mature-cap"
import { recordUsageDailyEvent } from "@/lib/mature/usage-daily"

export type MatureTurnMeter = {
  loadSiteMetrics(): Promise<SiteExplicitMetrics>
  loadTaleBeatCounts(_sessionId: string): Promise<TaleBeatHeatCounts>
  recordTurn(input: { explicit: boolean }): Promise<void>
}

function utcDayString(d: Date): string {
  return d.toISOString().slice(0, 10)
}

/** No-op until per-tale counters and aggregates are wired to persistence (K1b follow-up). */
export const noopMatureTurnMeter: MatureTurnMeter = {
  async loadSiteMetrics() {
    return EMPTY_SITE_EXPLICIT_METRICS
  },
  async loadTaleBeatCounts() {
    return EMPTY_TALE_BEAT_COUNTS
  },
  async recordTurn() {},
}

export const dbMatureTurnMeter: MatureTurnMeter = {
  async loadSiteMetrics() {
    try {
      const since = new Date()
      since.setUTCDate(since.getUTCDate() - 30)
      const sinceDay = utcDayString(since)
      const [row] = await db
        .select({
          rolling30DayExplicitTurns: sql<number>`coalesce(sum(${explicitUsageDaily.explicitTurns}), 0)::int`,
          rolling30DayTotalTurns: sql<number>`coalesce(sum(${explicitUsageDaily.totalTurns}), 0)::int`,
          calendarMonthExplicitPageViews: sql<number>`coalesce(sum(${explicitUsageDaily.explicitPageViews}), 0)::int`,
          calendarMonthTotalPageViews: sql<number>`coalesce(sum(${explicitUsageDaily.totalPageViews}), 0)::int`,
        })
        .from(explicitUsageDaily)
        .where(gte(explicitUsageDaily.utcDay, sinceDay))
      if (!row) return EMPTY_SITE_EXPLICIT_METRICS
      return {
        rolling30DayExplicitTurns: row.rolling30DayExplicitTurns ?? 0,
        rolling30DayTotalTurns: row.rolling30DayTotalTurns ?? 0,
        calendarMonthExplicitPageViews: row.calendarMonthExplicitPageViews ?? 0,
        calendarMonthTotalPageViews: row.calendarMonthTotalPageViews ?? 0,
      }
    } catch {
      return EMPTY_SITE_EXPLICIT_METRICS
    }
  },
  async loadTaleBeatCounts() {
    return EMPTY_TALE_BEAT_COUNTS
  },
  async recordTurn(input) {
    try {
      await recordUsageDailyEvent({
        totalTurn: true,
        explicitTurn: input.explicit,
      })
    } catch {
      // Table may be missing on older deploys; narration must still ship.
    }
  },
}

let activeMeter: MatureTurnMeter = dbMatureTurnMeter

/** Test hook only. */
export function setMatureTurnMeterForTests(meter: MatureTurnMeter): void {
  activeMeter = meter
}

export function getMatureTurnMeter(): MatureTurnMeter {
  return activeMeter
}