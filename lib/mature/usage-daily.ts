import "server-only"

import { sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { explicitUsageDaily } from "@/lib/db/schema"

function utcDayString(d = new Date()): string {
  return d.toISOString().slice(0, 10)
}

export async function recordUsageDailyEvent(input: {
  totalTurn?: boolean
  explicitTurn?: boolean
  totalPageView?: boolean
  explicitPageView?: boolean
  now?: Date
}): Promise<void> {
  const day = utcDayString(input.now ?? new Date())
  await db
    .insert(explicitUsageDaily)
    .values({
      utcDay: day,
      totalTurns: input.totalTurn ? 1 : 0,
      explicitTurns: input.explicitTurn ? 1 : 0,
      totalPageViews: input.totalPageView ? 1 : 0,
      explicitPageViews: input.explicitPageView ? 1 : 0,
    })
    .onConflictDoUpdate({
      target: explicitUsageDaily.utcDay,
      set: {
        totalTurns: sql`${explicitUsageDaily.totalTurns} + ${input.totalTurn ? 1 : 0}`,
        explicitTurns: sql`${explicitUsageDaily.explicitTurns} + ${input.explicitTurn ? 1 : 0}`,
        totalPageViews: sql`${explicitUsageDaily.totalPageViews} + ${input.totalPageView ? 1 : 0}`,
        explicitPageViews: sql`${explicitUsageDaily.explicitPageViews} + ${input.explicitPageView ? 1 : 0}`,
      },
    })
}