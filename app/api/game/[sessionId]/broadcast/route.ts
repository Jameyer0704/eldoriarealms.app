import { db } from "@/lib/db/index"
import { players, gameEvents, gameSessions } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { eq, and } from "drizzle-orm"
import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { logger } from "@/lib/logger"
import { rejectCrossOrigin } from "@/lib/security/origin"
import { isKicked, isPlayerMuted, parsePartyGate } from "@/lib/game/party-gate"

// Clients may only broadcast non-authoritative player events. narration /
// dice_roll / system / combat are written exclusively by the server engine —
// allowing clients to post them would let a player forge a DM narration with a
// favorable roll request and manipulate the server-authoritative dice
// resolution (resolvePendingRoll reads the latest narration event).
const broadcastSchema = z.object({
  eventType: z.literal("player_action"),
  eventData: z.record(z.unknown()).optional(),
})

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

  try {
    // Get user ID from anonymous auth
    const userId = await getUserId()

    const body = await request.json()
    const { eventType, eventData } = broadcastSchema.parse(body)

    // Verify player has access to this session
    const [player] = await db.select().from(players)
      .where(and(
        eq(players.session_id, sessionId),
        eq(players.user_id, userId)
      ))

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

    // Insert the event into game_events
    const [event] = await db.insert(gameEvents).values({
      session_id: sessionId,
      player_id: player.id,
      event_type: eventType,
      message: JSON.stringify(eventData || {}),
    }).returning()

    return NextResponse.json({
      success: true,
      eventId: event.id,
      timestamp: event.created_at,
    })
  } catch (error) {
    logger.error("broadcast_error", { sessionId, err: String(error) })
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to broadcast event" },
      { status: 500 }
    )
  }
}
