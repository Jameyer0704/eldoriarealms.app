import "server-only"
import { and, eq, gte, lt, sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { aiAuditLog } from "@/lib/db/schema"
import { microcentsToCents } from "@/lib/billing/ai-cost-rates"

const YEAR_MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/

export function utcMonthRange(yearMonth: string): { start: Date; end: Date } {
  const match = YEAR_MONTH_RE.exec(yearMonth)
  if (!match) throw new Error("yearMonth must be YYYY-MM")
  const year = parseInt(yearMonth.slice(0, 4), 10)
  const monthIndex = parseInt(yearMonth.slice(5, 7), 10) - 1
  const start = new Date(Date.UTC(year, monthIndex, 1))
  const end = new Date(Date.UTC(year, monthIndex + 1, 1))
  return { start, end }
}

export async function getUserMonthlyAiCostCents(userId: string, yearMonth: string): Promise<number> {
  const { start, end } = utcMonthRange(yearMonth)
  const [row] = await db
    .select({
      microcents: sql<number>`coalesce(sum(${aiAuditLog.estimated_cost_microcents}), 0)::bigint`,
    })
    .from(aiAuditLog)
    .where(
      and(eq(aiAuditLog.user_id, userId), gte(aiAuditLog.created_at, start), lt(aiAuditLog.created_at, end)),
    )
  return microcentsToCents(Number(row?.microcents ?? 0))
}