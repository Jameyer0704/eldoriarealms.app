import { resolvePendingRoll, sendPlayerAction, streamGameStoryOpening } from "@/app/actions/game-engine-actions"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import { AuthRequiredError, requirePlayUser } from "@/lib/auth"
import { rejectCrossOrigin } from "@/lib/security/origin"
import { DM_STREAM_MAX_BYTES, parseDmStreamFields, readBoundedJson } from "@/lib/security/request-body"

export const maxDuration = 60
export const dynamic = "force-dynamic"

/**
 * Streams dungeon-master tokens as they arrive, then sends `done` once the
 * narration is persisted. Story summaries, images, and speech are not part
 * of this response, so the client can unlock as soon as `done` arrives.
 */
export async function POST(req: Request) {
  if (process.env.ELDORIA_DEV_HARNESS === "1" && process.env.NODE_ENV !== "production") {
    const { installOfflineNarrator } = await import("@/lib/dev-harness/offline-narrator")
    installOfflineNarrator()
  }
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin

  // Oversized bodies return 413 Payload too large. Malformed JSON returns 400 Invalid request.
  const parsed = await readBoundedJson(req, DM_STREAM_MAX_BYTES)
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: parsed.status })
  }
  const fields = parseDmStreamFields(parsed.value)
  if (!fields.ok) {
    return Response.json({ error: fields.error }, { status: fields.status })
  }
  const body = fields.body
  const sessionId = body.sessionId

  try {
    await requirePlayUser()
  } catch (err) {
    if (err instanceof AuthRequiredError) {
      return Response.json({ error: "Sign in required", code: "AUTH_REQUIRED" }, { status: 401 })
    }
    throw err
  }

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      let closed = false
      const send = (payload: {
        type: string
        text?: string
        code?: string
        reset?: boolean
        roll?: {
          dice: string
          results: number[]
          modifier?: number
          total: number
          purpose?: string
          success?: boolean
          dc?: number
          advantage?: boolean
          disadvantage?: boolean
          dropped?: number[]
        }
      }) => {
        if (closed) return
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`))
        } catch {
          closed = true
        }
      }
      const onDelta = (text: string) => {
        if (text) send({ type: "delta", text })
      }
      const onStreamReset = () => {
        toldClient = false
        send({ type: "reset" })
      }
      let toldClient = false
      const onNarrationReady = () => {
        if (toldClient) return
        toldClient = true
        send({ type: "done" })
      }
      const onRollResolved = (roll: {
        dice: string
        results: number[]
        modifier?: number
        total: number
        purpose?: string
        success?: boolean
        dc?: number
        advantage?: boolean
        disadvantage?: boolean
        dropped?: number[]
      }) => {
        send({
          type: "roll",
          roll: {
            dice: roll.dice,
            results: roll.results,
            modifier: roll.modifier,
            total: roll.total,
            purpose: roll.purpose,
            success: roll.success,
            dc: roll.dc,
            ...(roll.advantage ? { advantage: true } : {}),
            ...(roll.disadvantage ? { disadvantage: true } : {}),
            ...(roll.dropped?.length ? { dropped: roll.dropped } : {}),
          },
        })
      }
      try {
        if (body.opening) {
          await streamGameStoryOpening(sessionId, { onDelta, onNarrationReady, onStreamReset })
        } else if (body.roll) {
          await resolvePendingRoll(sessionId, {
            onDelta,
            onNarrationReady,
            onStreamReset,
            onRollResolved,
            requestId: body.requestId,
          })
        } else {
          await sendPlayerAction(sessionId, body.action ?? "", false, {
            onDelta,
            onNarrationReady,
            onStreamReset,
            approach: body.approach,
            actionId: body.actionId,
            exploreTurn: body.exploreAction
              ? {
                  action: body.exploreAction.action as ExploreActionRequest["action"],
                  locationId: body.exploreAction.locationId,
                  ...(body.exploreAction.authoredGreetingId
                    ? { authoredGreetingId: body.exploreAction.authoredGreetingId }
                    : {}),
                  exploreState: body.exploreAction.exploreState as ExploreActionRequest["exploreState"],
                }
              : undefined,
          })
        }
        onNarrationReady()
      } catch (error) {
        const code = error instanceof Error ? error.message : "DM_UNAVAILABLE"
        if (!toldClient) send({ type: "error", code })
      } finally {
        closed = true
        try {
          controller.close()
        } catch {
          // Already closed.
        }
      }
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  })
}
