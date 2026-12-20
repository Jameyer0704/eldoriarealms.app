import "server-only"

import { and, asc, eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import {
  explicitAttestationAudit,
  gameEngineOutputs,
  gameEvents,
  gameSessions,
  user,
} from "@/lib/db/schema"
import { sessionEverMature } from "@/components/share/session-ever-mature"

/**
 * Public share allowlist.
 *
 * Creation records matureMode only as game_sessions.content_mode
 * ('mature' | 'standard'). Owner Mature records are user."matureOptIn",
 * user."matureAttestedAt", and explicit_attestation_audit.user_id.
 * A turn is shareable only when it is not the opening narration and the
 * engine row written for that turn has content_mode exactly 'standard'.
 * Missing rows, null modes, and query failures refuse.
 */
export async function publicShareAllowed(sessionId: string, turnId: string): Promise<boolean> {
  const session = sessionId.trim()
  const turn = turnId.trim()
  if (!session || !turn) return false

  try {
    if (await sessionEverMature(session)) return false
    if (await ownerOrSessionMature(session)) return false
    return await turnHasStandardEngineOutput(session, turn)
  } catch {
    return false
  }
}

export async function ownerOrSessionMature(sessionId: string): Promise<boolean> {
  const [session] = await db
    .select({
      content_mode: gameSessions.content_mode,
      owner_user_id: gameSessions.owner_user_id,
    })
    .from(gameSessions)
    .where(eq(gameSessions.id, sessionId))
    .limit(1)

  if (!session?.owner_user_id) return true
  if (session.content_mode !== "standard") return true

  const [owner] = await db
    .select({
      matureOptIn: user.matureOptIn,
      matureAttestedAt: user.matureAttestedAt,
    })
    .from(user)
    .where(eq(user.id, session.owner_user_id))
    .limit(1)

  if (!owner) return true
  if (owner.matureOptIn) return true
  if (owner.matureAttestedAt) return true

  const [attestation] = await db
    .select({ id: explicitAttestationAudit.id })
    .from(explicitAttestationAudit)
    .where(eq(explicitAttestationAudit.userId, session.owner_user_id))
    .limit(1)

  return Boolean(attestation)
}

function timeMs(value: Date | string | null | undefined): number | null {
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : null
  if (typeof value === "string" && value) {
    const parsed = Date.parse(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

async function turnHasStandardEngineOutput(sessionId: string, turnId: string): Promise<boolean> {
  const narrations = await db
    .select({
      id: gameEvents.id,
      player_id: gameEvents.player_id,
      created_at: gameEvents.created_at,
      event_type: gameEvents.event_type,
    })
    .from(gameEvents)
    .where(and(eq(gameEvents.session_id, sessionId), eq(gameEvents.event_type, "narration")))
    .orderBy(asc(gameEvents.created_at), asc(gameEvents.id))

  const eventIndex = narrations.findIndex((row) => row.id === turnId)
  if (eventIndex <= 0) return false

  const event = narrations[eventIndex]
  const previous = narrations[eventIndex - 1]
  const eventMs = timeMs(event?.created_at)
  const previousMs = timeMs(previous?.created_at)
  const playerId = event?.player_id?.trim() ?? ""
  if (!event || eventMs === null || previousMs === null || !playerId) return false

  const outputs = await db
    .select({
      id: gameEngineOutputs.id,
      player_id: gameEngineOutputs.player_id,
      content_mode: gameEngineOutputs.content_mode,
      created_at: gameEngineOutputs.created_at,
    })
    .from(gameEngineOutputs)
    .where(eq(gameEngineOutputs.session_id, sessionId))
    .orderBy(asc(gameEngineOutputs.created_at), asc(gameEngineOutputs.id))

  const gapOutputs = outputs.filter((output) => {
    const outputMs = timeMs(output.created_at)
    if (outputMs === null) return false
    if ((output.player_id?.trim() ?? "") !== playerId) return false
    return outputMs > previousMs && outputMs <= eventMs
  })
  if (gapOutputs.length === 0) return false
  if (gapOutputs.some((output) => output.content_mode !== "standard")) return false

  const matched = gapOutputs[gapOutputs.length - 1]
  const matchedMs = timeMs(matched?.created_at)
  if (!matched || matchedMs === null || matched.content_mode !== "standard") return false

  const narrationBetween = narrations.some((row) => {
    if (row.id === turnId) return false
    const rowMs = timeMs(row.created_at)
    return rowMs !== null && rowMs > matchedMs && rowMs < eventMs
  })
  return !narrationBetween
}
