import { getAuthSession } from "@/lib/auth"
import { steamyImageEligibilityForUser } from "@/lib/ai/image-eligibility-context"
import { planSteamyImageGeneration } from "@/lib/ai/mature-images"
import { resolveSceneImageModel } from "@/lib/ai/scene-image-models"
import { tierHasFeature } from "@/lib/billing/plans"
import { mediaAllowance } from "@/lib/billing/media-quota"
import { checkAiQuota, recordAiCall, refundCredits, spendCredits } from "@/lib/billing/quota"
import { evaluateSpendBreaker } from "@/lib/billing/spend-breaker"
import { estimateAiCallCostMicrocents } from "@/lib/billing/ai-cost-rates"
import { QUOTA_UNIT_COST } from "@/lib/billing/quota-math"
import { rejectCrossOrigin } from "@/lib/security/origin"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { logger } from "@/lib/logger"
import { buildSceneSpec } from "@/lib/scene/build-scene-spec"
import { sceneCacheKey } from "@/lib/scene/cache"
import { DbSceneImageCache } from "@/lib/scene/db-scene-cache"
import { sceneFallbackCompositeUrl } from "@/lib/scene/fallback-composite"
import { runSceneImagePipeline } from "@/lib/scene/pipeline"
import { loadBuiltinReferenceSheets } from "@/lib/scene/reference-sheets"
import { createMockSceneVisionAdapter } from "@/lib/scene/scene-route-mocks"
import { loadSceneSessionContext } from "@/lib/scene/session-scene-context"
import { buildScenePrompt } from "@/lib/scene/prompt-builder"
import { peekGeneratedArt } from "@/lib/art/cache"

export const maxDuration = 60

/** Hard policy on every scene render path (prompt builder + safety checks). */
const SCENE_ART_SAFETY_LINE = "No nudity, no sexual acts, no characters who could be under 21."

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

function displayUrlFromPipeline(imageUrl: string | undefined, spec: Parameters<typeof sceneFallbackCompositeUrl>[0]): string {
  if (imageUrl && !imageUrl.startsWith("generated:")) return imageUrl
  return sceneFallbackCompositeUrl(spec)
}

/**
 * Scene art from canon SceneSpec (mock pipeline until providers are wired).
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

    const sessionContext = await loadSceneSessionContext({
      userId,
      sessionId,
      location,
      characterClass,
      characterLook,
    })
    if ("error" in sessionContext) {
      const code = sessionContext.error === "forbidden" ? "FORBIDDEN" : "NOT_FOUND"
      return Response.json({ error: "Campaign not found", code }, { status: sessionContext.error === "forbidden" ? 403 : 404 })
    }

    const spec = buildSceneSpec({
      memory: sessionContext.memory,
      playerSavedLocation: sessionContext.playerLocation,
      appearance: sessionContext.appearance,
      mature: eligibility,
      tierOverride: imagePlan.artTier,
      aspect: "16:9",
    })

    const refSheets = loadBuiltinReferenceSheets()
    const promptPkg = buildScenePrompt(spec, refSheets)
    const imageModel = resolveSceneImageModel(spec.tier)
    const cacheKey = sceneCacheKey({
      spec,
      tier: spec.tier,
      seed: promptPkg.seed,
      model: imageModel,
    })

    const cached = await peekGeneratedArt(cacheKey)
    if (cached) {
      return Response.json({ imageUrl: cached } satisfies ImageGenerationResponse)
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

    const breaker = await evaluateSpendBreaker({ tier: quota.tier, inFlightFollowUp: false })
    if (!breaker.allowed && breaker.code) {
      await refundCredits(userId, quota.creditSpend)
      return Response.json(
        { error: breaker.playerMessage, code: breaker.code },
        { status: 429 },
      )
    }

    void SCENE_ART_SAFETY_LINE

    const cache = new DbSceneImageCache(imageModel)
    const outcome = await runSceneImagePipeline({
      spec,
      refSheets,
      cache,
      vision: createMockSceneVisionAdapter(),
      imageModel,
      generate: async ({ prompt, negative }) => {
        void prompt
        void negative
        return { imageRef: "mock-scene-image" }
      },
      fallbackComposite: sceneFallbackCompositeUrl,
    })

    const imageUrl = displayUrlFromPipeline(outcome.imageUrl, spec)
    if (outcome.phase !== "text_only" && imageUrl) {
      await cache.set(cacheKey, imageUrl)
      await recordAiCall({
        userId,
        kind: "image",
        callType: "scene_art",
        provider: "none",
        sessionId: sessionContext.sessionId ?? undefined,
        modelName: imageModel,
        contentMode: imagePlan.artTier === "steamy" ? "mature" : "standard",
        status: "ok",
        estimatedCostMicrocents: estimateAiCallCostMicrocents({
          model: imageModel,
          callType: "scene_art",
          units: 1,
        }),
      })
      return Response.json({ imageUrl } satisfies ImageGenerationResponse)
    }

    await recordAiCall({
      userId,
      kind: "other",
      callType: "scene_art",
      provider: "none",
      sessionId: sessionContext.sessionId ?? undefined,
      modelName: imageModel,
      contentMode: imagePlan.artTier === "steamy" ? "mature" : "standard",
      status: "error",
      estimatedCostMicrocents: 0,
    })
    await refundCredits(userId, quota.creditSpend)
    logger.warn("scene_image_mock_failed", { phase: outcome.phase, cacheKey: cacheKey.slice(0, 48) })
    return Response.json({ error: "Image generation unavailable" }, { status: 503 })
  } catch (error) {
    logger.error("image_generation_error", { err: String(error) })
    return Response.json({ error: "Failed to generate scene" }, { status: 500 })
  }
}