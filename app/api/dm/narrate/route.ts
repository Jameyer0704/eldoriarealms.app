import { sendPlayerAction } from "@/app/actions/game-engine-actions"
import { AuthRequiredError, requirePlayUser } from "@/lib/auth"
import { rejectCrossOrigin } from "@/lib/security/origin"

export const maxDuration = 60

export async function POST(req: Request) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin

  try {
    await requirePlayUser()
  } catch (err) {
    if (err instanceof AuthRequiredError) {
      return Response.json({ error: "Sign in required", code: "AUTH_REQUIRED" }, { status: 401 })
    }
    throw err
  }

  try {
    const { sessionId, playerAction, nsfwMode = false } = await req.json()

    await sendPlayerAction(sessionId, playerAction, nsfwMode)

    return Response.json({ success: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to narrate"
    const status =
      message === "RATE_LIMITED" ||
      message === "AI_QUOTA_EXCEEDED" ||
      message === "AI_SPEND_BREAKER_FREE" ||
      message === "AI_SPEND_BREAKER_GLOBAL"
        ? 429
        : 400
    return Response.json({ success: false, error: message }, { status })
  }
}
