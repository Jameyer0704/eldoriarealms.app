import { generateText } from "ai"
import { extractOpenRouterImageUrl } from "@/lib/ai/openrouter-image"
import {
  getImageFallbackModelId,
  getImageModelId,
  getXAIServicesKey,
  hasOpenRouter,
  OPENROUTER_BASE_URL,
  resolveNarrationRoute,
  textProviderOptions,
  XAI_ENDPOINTS,
} from "@/lib/ai/provider"
import { isXaiCreditFailure, loadXaiFailover, markXaiCreditsExhausted, shouldSkipXai } from "@/lib/ai/xai-failover"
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
  characterLook?: string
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
 * rate-limited per user. Scene art stays non-sexual; narration is what mature mode changes.
 */
export async function POST(req: Request) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin

  try {
    const { narration, location, characterClass, characterLook, matureMode = false, sessionId }: ImageGenerationRequest =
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

    // Scene art stays non-sexual even in mature campaigns. Mature mode only
    // changes narration. An attested adult is still required before the prompt
    // is allowed to lean romantic.
    const effectiveMature = matureMode && (await isAdultAccount())

    await loadXaiFailover()
    const artDirection = `You are an art director for a dark fantasy RPG game.
Convert the given story narration into a concise image generation prompt (max 100 words).
Focus on: setting, atmosphere, key characters/monsters, lighting, mood, action.
Style: "epic dark fantasy digital painting, detailed, dramatic lighting, painterly style, concept art quality"
${effectiveMature ? "A romantic mood is allowed: candlelight, longing glances, elegant clothing. " : ""}Keep every person clearly an adult. No nudity, no sexual acts, no characters who could be under 21.
Do NOT include text, UI elements, or player stats. Only describe the visual scene.`
    const artPrompt = `Location: ${location || "Eldoria"}\nHero appearance: ${characterLook || "fantasy romance heroine, elegant adventurer"}\nCharacter archetype: ${characterClass || "Adventurer"}\nNarration: ${narration.slice(0, 800)}`
    let promptRoute = resolveNarrationRoute(false)
    let imagePrompt: string
    try {
      imagePrompt = (
        await generateText({
          model: promptRoute.model,
          system: artDirection,
          prompt: artPrompt,
          maxOutputTokens: 150,
          abortSignal: AbortSignal.timeout(20000),
          providerOptions: promptRoute.provider === "xai" ? textProviderOptions(promptRoute.modelName) : undefined,
        })
      ).text
    } catch (err) {
      if (promptRoute.provider !== "xai" || !isXaiCreditFailure(err)) throw err
      await markXaiCreditsExhausted()
      promptRoute = resolveNarrationRoute(false)
      imagePrompt = (
        await generateText({
          model: promptRoute.model,
          system: artDirection,
          prompt: artPrompt,
          maxOutputTokens: 150,
          abortSignal: AbortSignal.timeout(20000),
        })
      ).text
    }

    const painted = `${imagePrompt}, epic fantasy RPG artwork, detailed digital painting, dramatic lighting, high quality`
    const xaiServicesKey = getXAIServicesKey()
    if (!shouldSkipXai() && xaiServicesKey) {
      try {
        const xaiResponse = await fetch(XAI_ENDPOINTS.IMAGES, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${xaiServicesKey}`,
          },
          body: JSON.stringify({
            model: getImageModelId(),
            prompt: painted,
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
              modelName: getImageModelId(),
              contentMode: effectiveMature ? "mature" : "standard",
            })
            return Response.json({ imageUrl, prompt: imagePrompt } satisfies ImageGenerationResponse)
          }
          logger.warn("image_xai_no_url", { body: JSON.stringify(xaiData).slice(0, 200) })
        } else {
          const errorText = await xaiResponse.text()
          logger.warn("image_xai_failed", { status: xaiResponse.status, err: errorText })
          if (isXaiCreditFailure({ status: xaiResponse.status, message: errorText })) {
            await markXaiCreditsExhausted()
          }
        }
      } catch (xaiError) {
        logger.warn("image_xai_error", { err: String(xaiError) })
        if (isXaiCreditFailure(xaiError)) await markXaiCreditsExhausted()
      }
    }

    if (shouldSkipXai() && hasOpenRouter()) {
      const backupModel = getImageFallbackModelId()
      try {
        const backup = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            "HTTP-Referer": process.env.BETTER_AUTH_URL || "http://localhost:3000",
            "X-Title": "Eldoria",
          },
          body: JSON.stringify({
            model: backupModel,
            messages: [{ role: "user", content: painted }],
            modalities: ["image", "text"],
          }),
        })
        if (backup.ok) {
          const payload = await backup.json()
          const imageUrl = extractOpenRouterImageUrl(payload)
          if (imageUrl) {
            await recordAiCall({
              userId,
              kind: "image",
              sessionId,
              modelName: backupModel,
              contentMode: effectiveMature ? "mature" : "standard",
            })
            return Response.json({ imageUrl, prompt: imagePrompt } satisfies ImageGenerationResponse)
          }
        } else {
          logger.warn("image_openrouter_failed", { status: backup.status, err: (await backup.text()).slice(0, 200) })
        }
      } catch (err) {
        logger.warn("image_openrouter_error", { err: String(err) })
      }
    }

    // No picture. The scene button stays; narration is unaffected.
    return Response.json({ error: "Image generation unavailable" }, { status: 503 })
  } catch (error) {
    logger.error("image_generation_error", { err: String(error) })
    return Response.json({ error: "Failed to generate scene" }, { status: 500 })
  }
}
