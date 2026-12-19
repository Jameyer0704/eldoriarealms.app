import { generateText } from "ai"
import { generateOpenRouterImage } from "@/lib/ai/openrouter-image"
import {
  hasOpenRouter,
  resolveNarrationRoute,
  textProviderOptions,
} from "@/lib/ai/provider"
import { isXaiCreditFailure, loadXaiFailover, markXaiCreditsExhausted } from "@/lib/ai/xai-failover"
import { getAuthSession } from "@/lib/auth"
import { steamyImageEligibilityForUser } from "@/lib/ai/image-eligibility-context"
import {
  buildSteamyImageNegativePrompt,
  buildSteamyImagePrompt,
  planSteamyImageGeneration,
} from "@/lib/ai/mature-images"
import { ROMANTASY_ART_NEGATIVE, ROMANTASY_ART_PREFIX } from "@/lib/art/direction"
import { tierHasFeature } from "@/lib/billing/plans"
import { mediaAllowance } from "@/lib/billing/media-quota"
import { checkAiQuota, recordAiCall, refundCredits, spendCredits } from "@/lib/billing/quota"
import { evaluateSpendBreaker } from "@/lib/billing/spend-breaker"
import { estimateAiCallCostMicrocents } from "@/lib/billing/ai-cost-rates"
import { QUOTA_UNIT_COST } from "@/lib/billing/quota-math"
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
}

/**
 * Scene art via OpenRouter image models (default: google/gemini-2.5-flash-image).
 * Gated: Hero (medium) tier and up; counts against monthly AI quota window.
 */
export async function POST(req: Request) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin

  const session = await getAuthSession()
  if (!session?.user?.id) {
    return Response.json({ error: "Sign in required", code: "AUTH_REQUIRED" }, { status: 401 })
  }
  const userId = session.user.id

  try {
    const body = (await req.json()) as ImageGenerationRequest
    const { narration, location, characterClass, characterLook, sessionId } = body
    void body.matureMode

    if (!narration) {
      return Response.json({ error: "No narration provided" }, { status: 400 })
    }

    if (!hasOpenRouter()) {
      return Response.json(
        { error: "Image generation is not configured. Set OPENROUTER_API_KEY.", code: "AI_NOT_CONFIGURED" },
        { status: 503 },
      )
    }

    let quota
    try {
      quota = await checkAiQuota(userId, { cost: QUOTA_UNIT_COST.image })
    } catch {
      return Response.json({ error: "Usage metering unavailable — try again shortly" }, { status: 503 })
    }

    if (!tierHasFeature(quota.tier, "images")) {
      return Response.json(
        { error: "Scene image generation requires the Hero plan or higher", code: "PLAN_REQUIRED" },
        { status: 403 },
      )
    }
    const sceneCap = await mediaAllowance(userId, "image", quota.tier)
    if (!sceneCap.allowed) {
      return Response.json(
        {
          error: `You've used all ${sceneCap.limit} scene illustrations this month`,
          code: "IMAGE_QUOTA_EXCEEDED",
        },
        { status: 429 },
      )
    }
    if (!quota.allowed) {
      return Response.json(
        { error: "AI turn allowance exhausted", code: "AI_QUOTA_EXCEEDED" },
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

    const eligibility = await steamyImageEligibilityForUser(userId, sessionId)
    const imagePlan = planSteamyImageGeneration({
      eligibility,
      sceneText: narration,
    })
    const matureArt = imagePlan.artTier === "steamy"

    if (quota.creditSpend > 0) {
      const paid = await spendCredits(userId, quota.creditSpend)
      if (!paid) {
        return Response.json(
          { error: "AI turn allowance exhausted", code: "AI_QUOTA_EXCEEDED" },
          { status: 429 },
        )
      }
    }

    const breaker = await evaluateSpendBreaker({ tier: quota.tier, inFlightFollowUp: false })
    if (!breaker.allowed && breaker.code) {
      return Response.json(
        { error: breaker.playerMessage, code: breaker.code },
        { status: 429 },
      )
    }

    await loadXaiFailover()
    const artDirection = `You are an art director for a dark fantasy romance RPG.
Convert the given story narration into a concise image generation prompt (max 100 words).
Focus on: setting, atmosphere, key characters, lighting, mood.
Style: "romantasy digital painting, soft jewel tones, dramatic candlelight, painterly, book-cover quality"
${matureArt ? "Suggestive romantic mood is allowed: candlelight, longing glances, elegant or partially draped clothing with intimate areas fully covered. " : ""}Keep every person clearly an adult. No nudity, no sexual acts, no characters who could be under 21.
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
      if (promptRoute.provider !== "xai" || !isXaiCreditFailure(err)) {
        await refundCredits(userId, quota.creditSpend)
        throw err
      }
      await markXaiCreditsExhausted()
      promptRoute = resolveNarrationRoute(false)
      try {
        imagePrompt = (
          await generateText({
            model: promptRoute.model,
            system: artDirection,
            prompt: artPrompt,
            maxOutputTokens: 150,
            abortSignal: AbortSignal.timeout(20000),
          })
        ).text
      } catch (promptErr) {
        await refundCredits(userId, quota.creditSpend)
        throw promptErr
      }
    }

    const basePainted = `${imagePrompt}, romantasy fantasy artwork, detailed digital painting, dramatic lighting, high quality`
    const painted = imagePlan.useSteamyPrompts
      ? buildSteamyImagePrompt(
          `${ROMANTASY_ART_PREFIX}, ${basePainted}`,
          "",
        )
      : basePainted
    const negative =
      imagePlan.useSteamyPrompts
        ? buildSteamyImageNegativePrompt(ROMANTASY_ART_NEGATIVE)
        : ROMANTASY_ART_NEGATIVE
    const imageResult = await generateOpenRouterImage(`${painted}. Negative prompt: ${negative}`)

    if (imageResult.imageUrl) {
      await recordAiCall({
        userId,
        kind: "image",
        callType: "scene_art",
        provider: "openrouter",
        sessionId,
        modelName: imageResult.model,
        contentMode: matureArt ? "mature" : "standard",
        status: "ok",
        estimatedCostMicrocents: estimateAiCallCostMicrocents({
          model: imageResult.model,
          callType: "scene_art",
          units: 1,
        }),
      })
      return Response.json({ imageUrl: imageResult.imageUrl } satisfies ImageGenerationResponse)
    }

    await recordAiCall({
      userId,
      kind: "other",
      callType: "scene_art",
      provider: "openrouter",
      sessionId,
      modelName: imageResult.model,
      contentMode: matureArt ? "mature" : "standard",
      status: "error",
      estimatedCostMicrocents: 0,
    })

    logger.warn("image_openrouter_failed", {
      status: imageResult.status,
      err: imageResult.error?.slice(0, 200),
      model: imageResult.model,
    })
    await refundCredits(userId, quota.creditSpend)
    return Response.json({ error: "Image generation unavailable" }, { status: 503 })
  } catch (error) {
    logger.error("image_generation_error", { err: String(error) })
    return Response.json({ error: "Failed to generate scene" }, { status: 500 })
  }
}