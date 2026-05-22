import { sql } from "@/lib/db"
import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"

const broadcastSchema = z.object({
  token: z.string(),
  eventType: z.string(),
  eventData: z.record(z.unknown()),
})

/**
 * Broadcast a game event to all players in a session
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params

  try {
    const body = await request.json()
    const { token, eventType, eventData } = broadcastSchema.parse(body)

    // Validate player has access to this session
    const [player] = await sql`
      SELECT id FROM players
      WHERE session_id = ${sessionId} AND player_token = ${token}
    `

    if (!player) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Insert the event into game_events
    const [event] = await sql`
      INSERT INTO game_events (session_id, player_id, event_type, event_data)
      VALUES (${sessionId}, ${player.id}, ${eventType}, ${JSON.stringify(eventData)})
      RETURNING id, created_at
    `

    return NextResponse.json({
      success: true,
      eventId: event.id,
      timestamp: event.created_at,
    })
  } catch (error) {
    console.error("[Broadcast] Error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to broadcast event" },
      { status: 500 }
    )
  }
}
