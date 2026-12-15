import { sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { logger } from "@/lib/logger"
import { retentionStatements } from "@/lib/db/retention"
import { sendDueAnnualRenewalNotices } from "@/lib/billing/annual-renewal-notices"

export const maxDuration = 60

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }

  const deleted: Record<string, number> = {}

  try {
    for (const statement of retentionStatements()) {
      const result = await db.execute(sql.raw(statement.sql))
      deleted[statement.name] = result.rowCount ?? 0
    }
    const renewalNotices = await sendDueAnnualRenewalNotices()
    logger.info("retention_cleanup", { deleted, renewalNotices })
    return Response.json({ ok: true, deleted, renewalNotices })
  } catch (err) {
    logger.error("retention_cleanup_failed", { err: String(err) })
    return Response.json({ ok: false }, { status: 500 })
  }
}