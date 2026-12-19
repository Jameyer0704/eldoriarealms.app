import { db } from "@/lib/db/index"
import { players, gameEvents, gameSessions } from "@/lib/db/schema"
import { AuthRequiredError, requirePlayUser } from "@/lib/auth"
import { eq, and } from "drizzle-orm"
import { NextRequest, NextResponse } from "next/server"
import { logger } from "@/lib/logger"
import { rejectCrossOrigin } from "@/lib/security/origin"
import { isKicked, isPlayerMuted, parsePartyGate } from "@/lib/game/party-gate"
import {
  BROADCAST_MAX_BYTES,
  parseBroadcastFields,
  readBoundedJson,
} from "@/lib/security/request-body"

// Clients may only broadcast non-authoritative player events. narration /
// dice_roll / system / combat are written exclusively by the server engine —
// allowing clients to post them would let a player forge a DM narration with a
// favorable roll request and manipulate the server-authoritative dice
// resolution (resolvePendingRoll reads the latest narration event).
/**
 * Broadcast a game event to all players in a session
 * Auth: Anonymous cookie-based
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const crossOrigin = rejectCrossOrigin(request)
  if (crossOrigin) return crossOrigin

  const { sessionId } = await params

  let userId: string
  try {
    userId = (await requirePlayUser()).id
  } catch (err) {
    if (err instanceof AuthRequiredError) {
      return NextResponse.json({ error: "Sign in required", code: "AUTH_REQUIRED" }, { status: 401 })
    }
    throw err
  }

  // Oversized bodies return 413 Payload too large. Malformed JSON returns 400 Invalid request.
  const parsed = await readBoundedJson(request, BROADCAST_MAX_BYTES)
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: parsed.status })
  }
  const fields = parseBroadcastFields(parsed.value)
  if (!fields.ok) {
    return NextResponse.json({ error: fields.error }, { status: fields.status })
  }

  try {
    const [player] = await db
      .select()
      .from(players)
      .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))

    if (!player) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (isPlayerMuted(Array.isArray(player.conditions) ? player.conditions : [])) {
      return NextResponse.json({ error: "MUTED" }, { status: 403 })
    }

    const [session] = await db
      .select({ story_memory: gameSessions.story_memory })
      .from(gameSessions)
      .where(eq(gameSessions.id, sessionId))
    const gate = parsePartyGate(
      session?.story_memory && typeof session.story_memory === "object"
        ? (session.story_memory as { partyGate?: unknown }).partyGate
        : null,
    )
    if (isKicked(gate, userId)) {
      return NextResponse.json({ error: "KICKED" }, { status: 403 })
    }

    const [event] = await db
      .insert(gameEvents)
      .values({
        session_id: sessionId,
        player_id: player.id,
        event_type: fields.eventType,
        message: JSON.stringify(fields.eventData || {}),
      })
      .returning()

    return NextResponse.json({
      success: true,
      eventId: event.id,
      timestamp: event.created_at,
    })
  } catch (error) {
    logger.error("broadcast_error", { sessionId, err: String(error) })
    return NextResponse.json({ error: "Failed to broadcast event" }, { status: 500 })
  }
}