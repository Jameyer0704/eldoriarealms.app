import { getXAIServicesKey, XAI_ENDPOINTS } from "@/lib/ai/provider"
import { isXaiCreditFailure, loadXaiFailover, markXaiCreditsExhausted, shouldSkipXai } from "@/lib/ai/xai-failover"
import { getUserId } from "@/lib/auth"
import { tierHasFeature } from "@/lib/billing/plans"
import { checkAiQuota, recordAiCall } from "@/lib/billing/quota"
import { rejectCrossOrigin } from "@/lib/security/origin"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { logger } from "@/lib/logger"

export const maxDuration = 30

interface TTSRequest {
  text: string
  voice?: "eve" | "ara" | "rex" | "sal" | "leo" // xAI voices
  speed?: number // 0.7 to 1.5
  sessionId?: string
}

/**
 * Text-to-Speech API using xAI TTS (XAI_API_KEY, direct API — no gateway)
 * Returns audio stream for narration playback.
 * Gated: Legend (advanced) tier and up; counts against monthly AI quota window;
 * rate-limited per user.
 */
export async function POST(req: Request) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin

  try {
    const { text, voice = "rex", speed = 1.0, sessionId }: TTSRequest = await req.json()

    if (!text || text.length === 0) {
      return Response.json({ error: "No text provided" }, { status: 400 })
    }

    const userId = await getUserId()

    let quota
    try {
      quota = await checkAiQuota(userId)
    } catch {
      // Fail closed: metering outage must not hand out free TTS compute.
      return Response.json({ error: "Usage metering unavailable — try again shortly" }, { status: 503 })
    }

    if (!tierHasFeature(quota.tier, "tts")) {
      return Response.json(
        { error: "Voice narration requires the Legend plan or higher", code: "PLAN_REQUIRED" },
        { status: 403 },
      )
    }
    if (!quota.allowed) {
      return Response.json(
        { error: "Monthly AI quota exhausted", code: "AI_QUOTA_EXCEEDED" },
        { status: 429 },
      )
    }

    const rate = await checkRateLimit(`tts:${userId}`, { limit: 10, windowSeconds: 60 })
    if (!rate.allowed) {
      return Response.json(
        { error: "Too many narration requests — slow down", code: "RATE_LIMITED" },
        { status: 429 },
      )
    }

    // Limit text length for TTS (xAI max is 15,000 characters)
    const truncatedText = text.slice(0, 15000)
    await loadXaiFailover()
    const xaiServicesKey = getXAIServicesKey()

    if (!shouldSkipXai() && xaiServicesKey) {
      try {
        const xaiResponse = await fetch(XAI_ENDPOINTS.TTS, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${xaiServicesKey}`,
          },
          body: JSON.stringify({
            text: truncatedText,
            voice_id: voice,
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
          await recordAiCall({ userId, kind: "tts", sessionId, modelName: "grok-tts" })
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
        if (isXaiCreditFailure({ status: xaiResponse.status, message: errorText })) {
          await markXaiCreditsExhausted()
        }
      } catch (xaiError) {
        logger.warn("tts_xai_error", { err: String(xaiError) })
        if (isXaiCreditFailure(xaiError)) await markXaiCreditsExhausted()
      }
    }

    // OpenRouter has no drop-in speech endpoint. Hide voice instead of failing the story.
    return Response.json(
      { error: "Voice narration is unavailable right now.", code: "TTS_UNAVAILABLE" },
      { status: 503 },
    )
  } catch (error) {
    logger.error("tts_error", { err: String(error) })
    return Response.json({ error: "TTS failed" }, { status: 500 })
  }
}
