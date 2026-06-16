import "server-only"
import { sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { logger } from "@/lib/logger"

export interface RateLimitResult {
  allowed: boolean
  /** Requests already used inside the current window (including this one). */
  used: number
  limit: number
}

/**
 * Postgres-backed fixed-window rate limiter (table: rate_limits, migration 012).
 * One atomic upsert per check; windows are aligned to windowSeconds boundaries.
 * Fails OPEN on database errors — the monthly quota is the hard backstop, and a
 * metering outage must not brick gameplay.
 */
export async function checkRateLimit(
  key: string,
  { limit, windowSeconds = 60 }: { limit: number; windowSeconds?: number },
): Promise<RateLimitResult> {
  try {
    const windowMs = windowSeconds * 1000
    const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs)

    const result = await db.execute(
      sql`INSERT INTO rate_limits (key, window_start, count)
          VALUES (${key}, ${windowStart}, 1)
          ON CONFLICT (key, window_start)
          DO UPDATE SET count = rate_limits.count + 1
          RETURNING count`,
    )
    const used = Number((result.rows[0] as { count: number | string }).count)

    // Opportunistic cleanup of stale windows (~1% of checks).
    if (Math.random() < 0.01) {
      const cutoff = new Date(Date.now() - 60 * 60 * 1000)
      db.execute(sql`DELETE FROM rate_limits WHERE window_start < ${cutoff}`).catch((err) =>
        logger.warn("rate_limit_cleanup_failed", { err: String(err) }),
      )
    }

    return { allowed: used <= limit, used, limit }
  } catch (err) {
    logger.error("rate_limit_check_failed", { key, err: String(err) })
    return { allowed: true, used: 0, limit }
  }
}

/** Client IP for per-IP limits (Vercel sets x-forwarded-for). */
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for")
  if (fwd) return fwd.split(",")[0].trim()
  return req.headers.get("x-real-ip") ?? "unknown"
}
