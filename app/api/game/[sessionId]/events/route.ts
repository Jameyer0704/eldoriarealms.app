import { sql } from "@/lib/db"
import { NextRequest } from "next/server"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

/**
 * Server-Sent Events endpoint for real-time game updates
 * 
 * Events sent:
 * - player_joined: A new player joined the session
 * - player_ready: A player's ready state changed
 * - player_updated: Player data updated (character creation, stats, etc.)
 * - game_started: The game has begun
 * - game_event: A game event occurred (dice roll, action, etc.)
 * - story_update: New story content from the DM
 * - ping: Keep-alive signal (every 30s)
 */

interface GameEvent {
  type: string
  data: unknown
  timestamp: number
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params
  const token = request.nextUrl.searchParams.get("token")

  if (!token) {
    return new Response("Unauthorized", { status: 401 })
  }

  // Validate player has access to this session
  const [player] = await sql`
    SELECT id FROM players
    WHERE session_id = ${sessionId} AND player_token = ${token}
  `

  if (!player) {
    return new Response("Unauthorized", { status: 401 })
  }

  // Create a readable stream for SSE
  const encoder = new TextEncoder()
  let intervalId: NodeJS.Timeout
  let lastEventId = 0

  const stream = new ReadableStream({
    async start(controller) {
      // Send initial connection event
      const connectEvent: GameEvent = {
        type: "connected",
        data: { sessionId, playerId: player.id },
        timestamp: Date.now(),
      }
      controller.enqueue(encoder.encode(`data: ${JSON.stringify(connectEvent)}\n\n`))

      // Function to check for updates
      const checkForUpdates = async () => {
        try {
          // Get recent game events since last check
          const events = await sql`
            SELECT id, event_type, event_data, player_id, created_at
            FROM game_events
            WHERE session_id = ${sessionId}
              AND id > ${lastEventId}
            ORDER BY id ASC
            LIMIT 50
          `

          for (const event of events) {
            const gameEvent: GameEvent = {
              type: event.event_type,
              data: {
                ...((typeof event.event_data === 'string' 
                  ? JSON.parse(event.event_data) 
                  : event.event_data) || {}),
                playerId: event.player_id,
                eventId: event.id,
              },
              timestamp: new Date(event.created_at).getTime(),
            }
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(gameEvent)}\n\n`))
            lastEventId = Math.max(lastEventId, event.id)
          }

          // Check for session status changes
          const [session] = await sql`
            SELECT status, started_at FROM game_sessions WHERE id = ${sessionId}
          `

          if (session) {
            // Get current players
            const players = await sql`
              SELECT id, player_name, character_name, character_class, character_race,
                     is_ready, level, current_hp, max_hp
              FROM players
              WHERE session_id = ${sessionId}
            `

            // Send player sync event periodically
            const syncEvent: GameEvent = {
              type: "sync",
              data: {
                sessionStatus: session.status,
                players: players.map(p => ({
                  id: p.id,
                  playerName: p.player_name,
                  characterName: p.character_name,
                  characterClass: p.character_class,
                  characterRace: p.character_race,
                  isReady: p.is_ready,
                  level: p.level,
                  currentHp: p.current_hp,
                  maxHp: p.max_hp,
                })),
              },
              timestamp: Date.now(),
            }
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(syncEvent)}\n\n`))
          }
        } catch (error) {
          console.error("[SSE] Error checking for updates:", error)
        }
      }

      // Initial data load
      await checkForUpdates()

      // Check for updates every 2 seconds
      intervalId = setInterval(checkForUpdates, 2000)

      // Send ping every 30 seconds to keep connection alive
      const pingInterval = setInterval(() => {
        const pingEvent: GameEvent = {
          type: "ping",
          data: null,
          timestamp: Date.now(),
        }
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(pingEvent)}\n\n`))
      }, 30000)

      // Cleanup on close
      request.signal.addEventListener("abort", () => {
        clearInterval(intervalId)
        clearInterval(pingInterval)
        controller.close()
      })
    },
    cancel() {
      if (intervalId) clearInterval(intervalId)
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
    },
  })
}
