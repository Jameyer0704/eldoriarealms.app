/**
 * When xAI is out of credits, every non-mature AI call moves to OpenRouter
 * for about an hour, then xAI is tried again. Mature narration is unchanged.
 *
 * The flag lives in memory and in app_flags (created on first use) so a new
 * serverless instance does not immediately hammer a drained xAI account.
 */

import { sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { logger } from "@/lib/logger"

export const XAI_FAILOVER_TTL_MS = 60 * 60 * 1000
const FLAG_KEY = "xai_openrouter_failover"

let failoverUntil = 0
let tableReady = false

export function forceOpenRouter(): boolean {
  const value = process.env.FORCE_OPENROUTER?.trim().toLowerCase()
  return value === "1" || value === "true" || value === "yes"
}

export function isXaiDown(now = Date.now()): boolean {
  return failoverUntil > now
}

/** Test hook. Production code should not call this. */
export function resetXaiFailoverForTests(): void {
  failoverUntil = 0
  tableReady = false
}

export function markXaiDown(until = Date.now() + XAI_FAILOVER_TTL_MS): void {
  failoverUntil = Math.max(failoverUntil, until)
}

/**
 * 402, or a 429 / message that says the account is out of credits.
 * A plain rate-limit 429 does not trip the hour-long switch.
 */
export function isXaiCreditFailure(error: { status?: number; message?: string } | unknown): boolean {
  const status =
    typeof error === "object" && error && "status" in error
      ? Number((error as { status?: number }).status)
      : typeof error === "object" && error && "statusCode" in error
        ? Number((error as { statusCode?: number }).statusCode)
        : undefined
  const message = (
    typeof error === "object" && error && "message" in error
      ? String((error as { message?: unknown }).message ?? "")
      : typeof error === "string"
        ? error
        : error instanceof Error
          ? error.message
          : ""
  ).toLowerCase()

  if (status === 402) return true
  const creditText =
    /insufficient[_\s-]?quota|insufficient[_\s-]?(?:credit|balance|funds)|out of credits|credit balance|payment required|billing hard limit|exceeded your (?:current )?quota|quota exceeded|spend limit|no credits/.test(
      message,
    )
  if (creditText) return true
  if (status === 429 && /quota|credit|balance|billing|spend/.test(message)) return true
  return false
}

/** Skip xAI for this request: forced, no key, or the sticky outage is still inside its hour. */
export function shouldSkipXai(hasXaiKey = !!process.env.XAI_API_KEY?.trim()): boolean {
  if (forceOpenRouter()) return true
  if (!hasXaiKey) return true
  return isXaiDown()
}

async function ensureFlagTable(): Promise<void> {
  if (tableReady) return
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS app_flags (
      key text PRIMARY KEY,
      until timestamptz NOT NULL
    )
  `)
  tableReady = true
}

export async function loadXaiFailover(): Promise<void> {
  if (isXaiDown() || forceOpenRouter()) return
  try {
    await ensureFlagTable()
    const result = await db.execute(
      sql`SELECT until FROM app_flags WHERE key = ${FLAG_KEY} AND until > NOW()`,
    )
    const row = result.rows[0] as { until?: Date | string } | undefined
    if (!row?.until) return
    const until = new Date(row.until).getTime()
    if (until > Date.now()) markXaiDown(until)
  } catch (err) {
    logger.warn("xai_failover_load_failed", { err: String(err) })
  }
}

export async function markXaiCreditsExhausted(): Promise<void> {
  const until = Date.now() + XAI_FAILOVER_TTL_MS
  markXaiDown(until)
  try {
    await ensureFlagTable()
    const untilDate = new Date(until)
    await db.execute(sql`
      INSERT INTO app_flags (key, until) VALUES (${FLAG_KEY}, ${untilDate})
      ON CONFLICT (key) DO UPDATE SET until = EXCLUDED.until
    `)
  } catch (err) {
    logger.warn("xai_failover_persist_failed", { err: String(err) })
  }
}
