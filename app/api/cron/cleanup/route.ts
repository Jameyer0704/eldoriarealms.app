import { sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { logger } from "@/lib/logger"

export const maxDuration = 60

/**
 * Retention job (Vercel Cron, see vercel.json):
 * - game_events older than 30 days on finished sessions
 * - expired session invites
 * - stale rate-limit windows
 * Vercel sends Authorization: Bearer ${CRON_SECRET} when the env var is set.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const events = await db.execute(
      sql`DELETE FROM game_events USING game_sessions s
          WHERE game_events.session_id = s.id
            AND s.status = 'finished'
            AND game_events.created_at < now() - interval '30 days'`,
    )
    const invites = await db.execute(
      sql`DELETE FROM session_invites WHERE expires_at < now() - interval '7 days'`,
    )
    const windows = await db.execute(
      sql`DELETE FROM rate_limits WHERE window_start < now() - interval '1 hour'`,
    )

    const summary = {
      events: events.rowCount ?? 0,
      invites: invites.rowCount ?? 0,
      rateWindows: windows.rowCount ?? 0,
    }
    logger.info("retention_cleanup", summary)
    return Response.json({ ok: true, deleted: summary })
  } catch (err) {
    logger.error("retention_cleanup_failed", { err: String(err) })
    return Response.json({ ok: false }, { status: 500 })
  }
}
