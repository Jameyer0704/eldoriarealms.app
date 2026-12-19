import { db } from "@/lib/db/index"
import { players, gameSessions, gameEvents } from "@/lib/db/schema"
import { AuthRequiredError, requirePlayUser } from "@/lib/auth"
import { eq, and, gt } from "drizzle-orm"
import { NextRequest } from "next/server"
import { logger } from "@/lib/logger"
import { isPlayerMuted } from "@/lib/game/party-gate"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"
export const maxDuration = 60
/** Close cleanly before the platform kills the function at 60s so clients reconnect. */
const SSE_STREAM_LIFETIME_MS = 50_000

/**
 * Server-Sent Events endpoint for real-time game updates
 * Auth: Anonymous cookie-based
 */

interface SseEvent {
  type: string
  data: unknown
  timestamp: number
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params

  let userId: string
  try {
    userId = (await requirePlayUser()).id
  } catch (err) {
    if (err instanceof AuthRequiredError) {
      return Response.json({ error: "Sign in required", code: "AUTH_REQUIRED" }, { status: 401 })
    }
    throw err
  }

  // Validate player has access to this session
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.session_id, sessionId),
      eq(players.user_id, userId)
    ))

  if (!player) {
    return new Response("Unauthorized", { status: 401 })
  }

  const sinceParam = request.nextUrl.searchParams.get("since")
  const sinceDate = sinceParam ? new Date(sinceParam) : null
  const resumeFrom =
    sinceDate && !Number.isNaN(sinceDate.getTime()) ? sinceDate : new Date(0)

  // Create a readable stream for SSE
  const encoder = new TextEncoder()
  let intervalId: NodeJS.Timeout
  let pingInterval: NodeJS.Timeout
  let rotateTimeout: NodeJS.Timeout
  // Cursor by event timestamp (event ids are UUIDs, not sequential)
  let lastTimestamp = resumeFrom
  // Only emit a sync frame when the session/player snapshot actually changes,
  // instead of re-broadcasting every 2s (reduces client work and bandwidth).
  let lastSyncHash = ""

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false
      const stop = () => {
        if (closed) return
        closed = true
        clearInterval(intervalId)
        clearInterval(pingInterval)
        if (rotateTimeout) clearTimeout(rotateTimeout)
        try {
          controller.close()
        } catch {
          // The client already hung up.
        }
      }
      const enqueue = (payload: SseEvent) => {
        if (closed) return
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`))
        } catch (error) {
          logger.warn("sse_enqueue_closed", { sessionId, err: String(error) })
          stop()
        }
      }

      // Send initial connection event
      enqueue({
        type: "connected",
        data: { sessionId, playerId: player.id },
        timestamp: Date.now(),
      })

      // Function to check for updates
      const checkForUpdates = async () => {
        if (closed) return
        try {
          // Get recent game events since last check
          const newEvents = await db.select().from(gameEvents)
            .where(and(
              eq(gameEvents.session_id, sessionId),
              gt(gameEvents.created_at, lastTimestamp)
            ))
            .orderBy(gameEvents.created_at)
            .limit(50)

          for (const event of newEvents) {
            lastTimestamp = event.created_at
            if (event.event_type === "moderation_report") {
              continue
            }
            enqueue({
              type: event.event_type,
              data: {
                message: event.message,
                playerId: event.player_id,
                eventId: event.id,
                ...((event.dice_data as Record<string, unknown>) || {}),
              },
              timestamp: event.created_at.getTime(),
            })
          }

          // Check for session status changes and send periodic sync
          const [gameSession] = await db.select().from(gameSessions)
            .where(eq(gameSessions.id, sessionId))

          if (gameSession) {
            // Get all players in session
            const sessionPlayers = await db.select().from(players)
              .where(eq(players.session_id, sessionId))

            const syncPayload = {
              sessionStatus: gameSession.status,
              currentTurnPlayerId: gameSession.current_turn_player_id ?? null,
              players: sessionPlayers.map(p => ({
                id: p.id,
                character_name: p.character_name,
                character_class: p.character_class,
                character_race: p.character_race,
                level: p.level,
                hit_points: p.hit_points,
                max_hit_points: p.max_hit_points,
                muted: isPlayerMuted(Array.isArray(p.conditions) ? p.conditions : []),
              })),
            }

            // Change-only: skip the frame when nothing relevant changed.
            const syncHash = JSON.stringify(syncPayload)
            if (syncHash !== lastSyncHash) {
              lastSyncHash = syncHash
              enqueue({
                type: "sync",
                data: syncPayload,
                timestamp: Date.now(),
              })
            }
          }
        } catch (error) {
          logger.error("sse_error", { sessionId, err: String(error) })
        }
      }

      // Initial data load
      await checkForUpdates()

      // Check for updates every 2 seconds
      intervalId = setInterval(checkForUpdates, 2000)

      // Send ping every 30 seconds to keep connection alive
      pingInterval = setInterval(() => {
        enqueue({
          type: "ping",
          data: null,
          timestamp: Date.now(),
        })
      }, 30000)

      rotateTimeout = setTimeout(() => {
        enqueue({
          type: "reconnect",
          data: { reason: "rotation" },
          timestamp: Date.now(),
        })
        stop()
      }, SSE_STREAM_LIFETIME_MS)

      // Cleanup on close
      request.signal.addEventListener("abort", stop)
    },
    cancel() {
      if (intervalId) clearInterval(intervalId)
      if (pingInterval) clearInterval(pingInterval)
      if (rotateTimeout) clearTimeout(rotateTimeout)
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
