import { getXAIServicesKey, XAI_ENDPOINTS } from "@/lib/ai/provider"
import { getUserId } from "@/lib/auth"
import { tierHasFeature } from "@/lib/billing/plans"
import { checkAiQuota, recordAiCall, refundCredits, spendCredits } from "@/lib/billing/quota"
import { QUOTA_UNIT_COST } from "@/lib/billing/quota-math"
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
 * Gated: Legend (advanced) tier and up; each narration spends 2 quota units;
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
      quota = await checkAiQuota(userId, { cost: QUOTA_UNIT_COST.tts })
    } catch {
      // Fail closed: metering outage must not hand out free TTS compute.
      return Response.json(
        { error: "Usage metering unavailable — try again shortly" },
        { status: 503 },
      )
    }

    if (!tierHasFeature(quota.tier, "tts")) {
      return Response.json(
        { error: "Voice narration requires the Legend plan or higher", code: "PLAN_REQUIRED" },
        { status: 403 },
      )
    }
    if (!quota.allowed) {
      return Response.json(
        { error: "AI turn allowance exhausted", code: "AI_QUOTA_EXCEEDED" },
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
    const xaiServicesKey = getXAIServicesKey()

    if (!xaiServicesKey) {
      logger.warn("tts_xai_key_missing", {})
      return Response.json(
        { error: "TTS not configured - please set XAI_API_KEY" },
        { status: 503 },
      )
    }

    if (quota.creditSpend > 0) {
      const paid = await spendCredits(userId, quota.creditSpend)
      if (!paid) {
        return Response.json(
          { error: "AI turn allowance exhausted", code: "AI_QUOTA_EXCEEDED" },
          { status: 429 },
        )
      }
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
        await recordAiCall({ userId, kind: "tts", sessionId, modelName: "grok-tts" })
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

    // xAI TTS call failed — return the banked turns and a graceful error
    await refundCredits(userId, quota.creditSpend)
    return Response.json({ error: "Text-to-speech generation failed" }, { status: 503 })
  } catch (error) {
    logger.error("tts_error", { err: String(error) })
    return Response.json({ error: "TTS failed" }, { status: 500 })
  }
}
