import { db } from "@/lib/db/index"
import { players, gameEvents } from "@/lib/db/schema"
import { auth } from "@/lib/auth"
import { eq, and } from "drizzle-orm"
import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { headers } from "next/headers"

const broadcastSchema = z.object({
  eventType: z.string(),
  eventData: z.record(z.unknown()).optional(),
})

/**
 * Broadcast a game event to all players in a session
 * Auth: Cookie-based via Better Auth
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params

  try {
    // Check authentication
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { eventType, eventData } = broadcastSchema.parse(body)

    // Verify player has access to this session
    const [player] = await db.select().from(players)
      .where(and(
        eq(players.sessionId, sessionId),
        eq(players.userId, session.user.id)
      ))

    if (!player) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Insert the event into game_events
    const [event] = await db.insert(gameEvents).values({
      sessionId,
      playerId: player.id,
      userId: session.user.id,
      eventType,
      message: JSON.stringify(eventData || {}),
    }).returning()

    return NextResponse.json({
      success: true,
      eventId: event.id,
      timestamp: event.createdAt,
    })
  } catch (error) {
    console.error("[Broadcast] Error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to broadcast event" },
      { status: 500 }
    )
  }
}
