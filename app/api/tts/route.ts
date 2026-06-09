import { getXAIServicesKey, XAI_ENDPOINTS } from "@/lib/ai/provider"
import { logger } from "@/lib/logger"

export const maxDuration = 30

interface TTSRequest {
  text: string
  voice?: "eve" | "ara" | "rex" | "sal" | "leo" // xAI voices
  speed?: number // 0.7 to 1.5
}

/**
 * Text-to-Speech API using xAI TTS (XAI_API_KEY, direct API — no gateway)
 * Returns audio stream for narration playback
 */
export async function POST(req: Request) {
  try {
    const { text, voice = "rex", speed = 1.0 }: TTSRequest = await req.json()

    if (!text || text.length === 0) {
      return Response.json({ error: "No text provided" }, { status: 400 })
    }

    // Limit text length for TTS (xAI max is 15,000 characters)
    const truncatedText = text.slice(0, 15000)
    const xaiServicesKey = getXAIServicesKey()

    if (!xaiServicesKey) {
      logger.warn("tts_xai_key_missing", {})
      return Response.json(
        { error: "TTS not configured - please set XAI_API_KEY" },
        { status: 503 },
      )
    }

    // Call xAI TTS directly (XAI_API_KEY, no Vercel AI Gateway)
    try {
      const xaiResponse = await fetch(XAI_ENDPOINTS.TTS, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${xaiServicesKey}`,
        },
        body: JSON.stringify({
          text: truncatedText,
          voice_id: voice, // xAI uses voice_id, not voice
          language: "en",
          speed: Math.max(0.7, Math.min(1.5, speed)),
          output_format: {
            codec: "mp3",
            sample_rate: 24000,
            bit_rate: 128000,
          },
        }),
      })

      if (xaiResponse.ok) {
        // Stream the audio directly
        return new Response(xaiResponse.body, {
          headers: {
            "Content-Type": "audio/mpeg",
            "Cache-Control": "public, max-age=3600",
            "X-Provider": "xai",
          },
        })
      }

      const errorText = await xaiResponse.text()
      logger.warn("tts_xai_failed", { status: xaiResponse.status, err: errorText })
    } catch (xaiError) {
      logger.warn("tts_xai_error", { err: String(xaiError) })
    }

    // xAI TTS call failed — return graceful error
    return Response.json({ error: "Text-to-speech generation failed" }, { status: 503 })
  } catch (error) {
    logger.error("tts_error", { err: String(error) })
    return Response.json(
      { error: error instanceof Error ? error.message : "TTS failed" },
      { status: 500 },
    )
  }
}
