import { rejectCrossOrigin } from "@/lib/security/origin"

export const maxDuration = 30

/**
 * Narration audio is played in the browser via the Web Speech API (see useTTS).
 * This route remains only so old clients get a clear response instead of 404.
 */
export async function POST(req: Request) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin

  return Response.json(
    {
      error: "Server TTS is disabled. Use in-browser Listen in the story panel.",
      code: "TTS_CLIENT_ONLY",
    },
    { status: 410 },
  )
}
