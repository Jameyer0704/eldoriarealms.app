import { db } from "@/lib/db/index"
import { players, gameSessions, gameEvents } from "@/lib/db/schema"
import { auth } from "@/lib/auth"
import { eq, and, gt } from "drizzle-orm"
import { NextRequest } from "next/server"
import { headers } from "next/headers"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

/**
 * Server-Sent Events endpoint for real-time game updates
 * Auth: Cookie-based via Better Auth
 * 
 * Events sent:
 * - connected: Client successfully connected
 * - player_joined: A new player joined the session
 * - player_ready: A player's ready state changed
 * - game_started: The game has begun
 * - narration: Story content from the DM
 * - player_action: Player action taken
 * - dice_roll: Dice roll result
 * - sync: Periodic synchronization of game state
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

  // Check authentication
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 })
  }

  // Validate player has access to this session
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.sessionId, sessionId),
      eq(players.userId, session.user.id)
    ))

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
          const newEvents = await db.select().from(gameEvents)
            .where(and(
              eq(gameEvents.sessionId, sessionId),
              gt(gameEvents.id, lastEventId)
            ))
            .orderBy(gameEvents.createdAt)
            .limit(50)

          for (const event of newEvents) {
            const gameEvent: GameEvent = {
              type: event.eventType,
              data: {
                message: event.message,
                playerId: event.playerId,
                eventId: event.id,
                ...(event.diceData || {}),
              },
              timestamp: event.createdAt.getTime(),
            }
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(gameEvent)}\n\n`))
            lastEventId = event.id
          }

          // Check for session status changes and send periodic sync
          const [gameSession] = await db.select().from(gameSessions)
            .where(eq(gameSessions.id, sessionId))

          if (gameSession) {
            // Get all players in session
            const sessionPlayers = await db.select().from(players)
              .where(eq(players.sessionId, sessionId))

            // Send player sync event periodically
            const syncEvent: GameEvent = {
              type: "sync",
              data: {
                sessionStatus: gameSession.status,
                currentTurnPlayerId: gameSession.currentTurnPlayerId,
                players: sessionPlayers.map(p => ({
                  id: p.id,
                  characterName: p.characterName,
                  characterClass: p.characterClass,
                  characterRace: p.characterRace,
                  level: p.level,
                  hitPoints: p.hitPoints,
                  maxHitPoints: p.maxHitPoints,
                  isConnected: p.isConnected,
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
