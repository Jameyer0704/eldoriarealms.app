import { getXAIServicesKey, XAI_ENDPOINTS } from "@/lib/ai/provider"

export const maxDuration = 30

interface TTSRequest {
  text: string
  voice?: "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer"
  speed?: number // 0.25 to 4.0
}

/**
 * Text-to-Speech API using xAI (primary with XAI_API_KEY) or OpenAI (fallback)
 * Returns audio stream for narration playback
 */
export async function POST(req: Request) {
  try {
    const { text, voice = "onyx", speed = 1.0 }: TTSRequest = await req.json()

    if (!text || text.length === 0) {
      return Response.json({ error: "No text provided" }, { status: 400 })
    }

    // Limit text length for TTS (most services have limits)
    const truncatedText = text.slice(0, 4096)
    const xaiServicesKey = getXAIServicesKey()

    // Try xAI TTS first if configured with XAI_API_KEY
    if (xaiServicesKey) {
      try {
        const xaiResponse = await fetch(XAI_ENDPOINTS.TTS, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${xaiServicesKey}`,
          },
          body: JSON.stringify({
            model: "grok-audio-tts",
            input: truncatedText,
            voice: voice,
            speed: Math.max(0.25, Math.min(4.0, speed)),
            response_format: "mp3",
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
        } else {
          const errorText = await xaiResponse.text()
          console.warn("[TTS] xAI failed:", errorText)
        }
      } catch (xaiError) {
        console.warn("[TTS] xAI error:", xaiError)
      }
    }

    // Fallback to OpenAI TTS via Gateway
    const fallbackKey = process.env.AI_GATEWAY_API_KEY || process.env.OPENAI_API_KEY
    if (!fallbackKey) {
      return Response.json(
        { error: "TTS not configured - please set XAI_API_KEY or OPENAI_API_KEY" },
        { status: 503 },
      )
    }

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
          input: truncatedText,
          voice: voice,
          speed: Math.max(0.25, Math.min(4.0, speed)),
          response_format: "mp3",
        }),
      },
    )

    if (!gatewayResponse.ok) {
      const error = await gatewayResponse.text()
      console.error("[TTS] Fallback failed:", error)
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
    console.error("[TTS] Error:", error)
    return Response.json(
      { error: error instanceof Error ? error.message : "TTS failed" },
      { status: 500 },
    )
  }
}
