import { getXAIServicesKey, XAI_ENDPOINTS } from "@/lib/ai/provider"
import { logger } from "@/lib/logger"

export const maxDuration = 30

interface TTSRequest {
  text: string
  voice?: "eve" | "ara" | "rex" | "sal" | "leo" // xAI voices
  speed?: number // 0.7 to 1.5
}

/**
 * Text-to-Speech API using xAI (primary with XAI_API_KEY) or OpenAI (fallback)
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

    // Try xAI TTS first if configured with XAI_API_KEY
    if (xaiServicesKey) {
      try {
        console.log("[v0] Calling xAI TTS API:", XAI_ENDPOINTS.TTS)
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
          console.log("[v0] xAI TTS success")
          // Stream the audio directly
          return new Response(xaiResponse.body, {
            headers: {
              "Content-Type": "audio/mpeg",
              "Cache-Control": "public, max-age=3600",
              "X-Provider": "xai",
            },
          })
        } else {
          const errorText = await xaiResponse.text()
          logger.warn("tts_xai_failed", { status: xaiResponse.status, err: errorText })
        }
      } catch (xaiError) {
        logger.warn("tts_xai_error", { err: String(xaiError) })
      }
    } else {
      logger.warn("tts_xai_key_missing", {})
    }

    // Fallback to OpenAI TTS via Gateway
    const fallbackKey = process.env.AI_GATEWAY_API_KEY || process.env.OPENAI_API_KEY
    if (!fallbackKey) {
      return Response.json(
        { error: "TTS not configured - please set XAI_API_KEY or OPENAI_API_KEY" },
        { status: 503 },
      )
    }

    // Fallback to OpenAI TTS via Gateway (if xAI not available or fails)
    // Note: OpenAI has different voice names, so we map xAI voices to similar OpenAI voices
    const voiceMap: Record<string, "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer"> = {
      rex: "onyx",    // professional
      eve: "nova",    // upbeat
      ara: "nova",    // friendly
      sal: "fable",   // balanced
      leo: "echo",    // authoritative
    }
    const openaiVoice = voiceMap[voice] || "onyx"

    const gatewayResponse = await fetch(
      "https://api.openai.com/v1/audio/speech",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${fallbackKey}`,
        },
        body: JSON.stringify({
          model: "tts-1",
          input: truncatedText.slice(0, 4096), // OpenAI limit is 4096
          voice: openaiVoice,
          speed: Math.max(0.25, Math.min(4.0, speed)),
          response_format: "mp3",
        }),
      },
    )

    if (!gatewayResponse.ok) {
      const error = await gatewayResponse.text()
      logger.error("tts_fallback_failed", { err: error })
      return Response.json({ error: "Text-to-speech generation failed" }, { status: 500 })
    }

    return new Response(gatewayResponse.body, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=3600",
        "X-Provider": "openai-fallback",
      },
    })
  } catch (error) {
    logger.error("tts_error", { err: String(error) })
    return Response.json(
      { error: error instanceof Error ? error.message : "TTS failed" },
      { status: 500 },
    )
  }
}
