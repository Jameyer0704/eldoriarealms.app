import { generateText } from "ai"
import { createXai } from "@ai-sdk/xai"
import { getXAIServicesKey, XAI_ENDPOINTS, XAI_MODELS } from "@/lib/ai/provider"
import { getUserId, isAdultAccount } from "@/lib/auth"
import { tierHasFeature } from "@/lib/billing/plans"
import { checkAiQuota, recordAiCall } from "@/lib/billing/quota"
import { rejectCrossOrigin } from "@/lib/security/origin"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { logger } from "@/lib/logger"

export const maxDuration = 60

interface ImageGenerationRequest {
  narration: string
  location?: string
  characterClass?: string
  matureMode?: boolean
  sessionId?: string
}

interface ImageGenerationResponse {
  imageUrl: string
  prompt: string
}

/**
 * Generate a scene image using xAI Grok Imagine (direct xAI API, no gateway).
 * Gated: Hero (medium) tier and up; counts against monthly AI quota window;
 * rate-limited per user. matureMode requires the mature perk, not just a flag.
 */
export async function POST(req: Request) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin

  try {
    const { narration, location, characterClass, matureMode = false, sessionId }: ImageGenerationRequest =
      await req.json()

    if (!narration) {
      return Response.json({ error: "No narration provided" }, { status: 400 })
    }

    const userId = await getUserId()

    let quota
    try {
      quota = await checkAiQuota(userId)
    } catch {
      // Fail closed: metering outage must not hand out free image compute.
      return Response.json({ error: "Usage metering unavailable — try again shortly" }, { status: 503 })
    }

    if (!tierHasFeature(quota.tier, "images")) {
      return Response.json(
        { error: "Scene image generation requires the Hero plan or higher", code: "PLAN_REQUIRED" },
        { status: 403 },
      )
    }
    if (!quota.allowed) {
      return Response.json(
        { error: "Monthly AI quota exhausted", code: "AI_QUOTA_EXCEEDED" },
        { status: 429 },
      )
    }

    const rate = await checkRateLimit(`image:${userId}`, { limit: 6, windowSeconds: 60 })
    if (!rate.allowed) {
      return Response.json(
        { error: "Too many image requests — slow down", code: "RATE_LIMITED" },
        { status: 429 },
      )
    }

    // Mature imagery is gated the same way as the DM: tier perk AND an attested
    // adult account (server-side age gate), not just the client flag.
    const effectiveMature =
      matureMode && tierHasFeature(quota.tier, "mature") && (await isAdultAccount())

    const xaiServicesKey = getXAIServicesKey()

    if (!xaiServicesKey) {
      logger.warn("image_xai_key_missing", {})
      return Response.json({ error: "Image generation not configured - please set XAI_API_KEY" }, { status: 503 })
    }

    // Build an xAI model instance directly (no Vercel AI Gateway)
    const xai = createXai({ apiKey: xaiServicesKey })

    // Generate an optimized image prompt from the narration
    const { text: imagePrompt } = await generateText({
      model: xai("grok-3-mini"),
      system: `You are an art director for a dark fantasy RPG game.
Convert the given story narration into a concise image generation prompt (max 100 words).
Focus on: setting, atmosphere, key characters/monsters, lighting, mood, action.
Style: "epic dark fantasy digital painting, detailed, dramatic lighting, painterly style, concept art quality"
${effectiveMature ? "This is for mature audiences. Include appropriate dark/violent themes if relevant to the scene." : "Keep content suitable for general audiences."}
Do NOT include text, UI elements, or player stats. Only describe the visual scene.`,
      prompt: `Location: ${location || "Eldoria"}\nCharacter Class: ${characterClass || "Adventurer"}\nNarration: ${narration.slice(0, 800)}`,
      maxOutputTokens: 150,
      abortSignal: AbortSignal.timeout(20000),
    })

    // Generate image via xAI Grok Imagine (XAI_API_KEY, direct API — no gateway)
    try {
      const xaiResponse = await fetch(XAI_ENDPOINTS.IMAGES, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${xaiServicesKey}`,
        },
        body: JSON.stringify({
          model: XAI_MODELS.IMAGE, // "grok-imagine-image-quality"
          prompt: `${imagePrompt}, epic fantasy RPG artwork, detailed digital painting, dramatic lighting, high quality`,
          n: 1,
          aspect_ratio: "1:1",
        }),
      })

      if (xaiResponse.ok) {
        const xaiData = await xaiResponse.json()
        const imageUrl = xaiData?.data?.[0]?.url

        if (imageUrl) {
          await recordAiCall({
            userId,
            kind: "image",
            sessionId,
            modelName: XAI_MODELS.IMAGE,
            contentMode: effectiveMature ? "mature" : "standard",
          })
          return Response.json({
            imageUrl,
            prompt: imagePrompt,
          } satisfies ImageGenerationResponse)
        }

        logger.warn("image_xai_no_url", { body: JSON.stringify(xaiData).slice(0, 200) })
      } else {
        const errorText = await xaiResponse.text()
        logger.warn("image_xai_failed", { status: xaiResponse.status, err: errorText })
      }
    } catch (xaiError) {
      logger.warn("image_xai_error", { err: String(xaiError) })
    }

    // xAI image call failed — return graceful no-image response
    return Response.json({ error: "Image generation unavailable" }, { status: 503 })
  } catch (error) {
    logger.error("image_generation_error", { err: String(error) })
    return Response.json({ error: "Failed to generate scene" }, { status: 500 })
  }
}
