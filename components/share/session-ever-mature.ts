import "server-only"

import { and, eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { aiAuditLog, gameEngineOutputs, gameSessions } from "@/lib/db/schema"

/**
 * Session-level Mature Mode gate for public shares.
 * Refuse when the live session is mature, or any recorded turn/audit row for
 * that session was mature. Missing sessions and query failures fail closed.
 */
export async function sessionEverMature(sessionId: string): Promise<boolean> {
  const id = sessionId?.trim() ?? ""
  if (!id) return true

  try {
    const [session] = await db
      .select({ content_mode: gameSessions.content_mode })
      .from(gameSessions)
      .where(eq(gameSessions.id, id))
      .limit(1)

    if (!session) return true
    if (session.content_mode === "mature") return true

    const [audit] = await db
      .select({ id: aiAuditLog.id })
      .from(aiAuditLog)
      .where(and(eq(aiAuditLog.session_id, id), eq(aiAuditLog.content_mode, "mature")))
      .limit(1)
    if (audit) return true

    const [output] = await db
      .select({ id: gameEngineOutputs.id })
      .from(gameEngineOutputs)
      .where(and(eq(gameEngineOutputs.session_id, id), eq(gameEngineOutputs.content_mode, "mature")))
      .limit(1)
    if (output) return true

    return false
  } catch {
    return true
  }
}
