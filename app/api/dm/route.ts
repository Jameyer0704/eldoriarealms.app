import { sendPlayerAction } from "@/app/actions/game-engine-actions"

export const maxDuration = 60

export async function POST(req: Request) {
  try {
    const { sessionId, playerToken, action, nsfwMode = false } = await req.json()

    await sendPlayerAction(sessionId, playerToken, action, nsfwMode)

    return Response.json({ success: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to process game action"
    return Response.json({ success: false, error: message }, { status: 400 })
  }
}
