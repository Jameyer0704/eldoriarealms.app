import { generateOpenRouterImage } from "@/lib/ai/openrouter-image"
import { hasOpenRouter } from "@/lib/ai/provider"
import type { CharacterGender } from "@/lib/game/character-meta"
import { getAuthSession } from "@/lib/auth"
import { mediaAllowance } from "@/lib/billing/media-quota"
import { tierHasFeature } from "@/lib/billing/plans"
import { getUserTier, recordAiCall } from "@/lib/billing/quota"
import { evaluateSpendBreaker } from "@/lib/billing/spend-breaker"
import { estimateAiCallCostMicrocents } from "@/lib/billing/ai-cost-rates"
import { rejectCrossOrigin } from "@/lib/security/origin"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { logger } from "@/lib/logger"
import { peekGeneratedArt, getOrCreateGeneratedArt } from "@/lib/art/cache"
import {
  buildPlayerPortraitPrompt,
  portraitCacheKey,
  type PortraitPromptInput,
} from "@/lib/art/portrait-prompt"
import { fictionLimitViolation } from "@/lib/ai/fiction-limits"
import { steamyImageEligibilityForUser } from "@/lib/ai/image-eligibility-context"
import {
  buildImageTierCacheKey,
  buildSteamyImagePrompt,
  planSteamyImageGeneration,
} from "@/lib/ai/mature-images"

export const maxDuration = 60

export async function POST(req: Request) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin

  const session = await getAuthSession()
  if (!session?.user?.id) {
    return Response.json({ error: "Sign in required", code: "AUTH_REQUIRED" }, { status: 401 })
  }
  const userId = session.user.id

  try {
    const look = (await req.json()) as PortraitPromptInput & { steamyEligible?: boolean }
    void look.steamyEligible

    if (!hasOpenRouter()) {
      return Response.json(
        { error: "Portrait preview is not configured.", code: "AI_NOT_CONFIGURED", fallback: "silhouette" },
        { status: 503 },
      )
    }

    const eligibility = await steamyImageEligibilityForUser(userId)
    const basePrompt = buildPlayerPortraitPrompt(look)
    const imagePlan = planSteamyImageGeneration({
      eligibility,
      sceneText: basePrompt,
    })
    const key = buildImageTierCacheKey(portraitCacheKey(look), imagePlan.artTier)
    const cachedUrl = await peekGeneratedArt(key)
    if (cachedUrl) {
      return Response.json({ imageUrl: cachedUrl, cached: true, fallback: null })
    }

    const tier = await getUserTier(userId)
    if (!tierHasFeature(tier, "images")) {
      return Response.json(
        { error: "Portrait previews require the Hero plan or higher", code: "PLAN_REQUIRED" },
        { status: 403 },
      )
    }
    const portraitCap = await mediaAllowance(userId, "portrait")
    if (!portraitCap.allowed) {
      return Response.json(
        { error: `Portrait limit reached (${portraitCap.limit}/month)`, code: "PORTRAIT_QUOTA_EXCEEDED" },
        { status: 429 },
      )
    }
    const rate = await checkRateLimit(`portrait:${userId}`, { limit: 8, windowSeconds: 3600 })
    if (!rate.allowed) {
      return Response.json({ error: "Portrait limit for now — try again later." }, { status: 429 })
    }

    const prompt = imagePlan.useSteamyPrompts
      ? buildSteamyImagePrompt(basePrompt, "character portrait")
      : basePrompt
    if (fictionLimitViolation(prompt)) {
      return Response.json({ imageUrl: null, cached: false, fallback: "silhouette" })
    }

    const breaker = await evaluateSpendBreaker({ tier, inFlightFollowUp: false })
    if (!breaker.allowed && breaker.code) {
      return Response.json({ error: breaker.playerMessage, code: breaker.code }, { status: 429 })
    }

    const imageUrl = await getOrCreateGeneratedArt(key, () => prompt)
    if (imageUrl) {
      await recordAiCall({
        userId,
        kind: "portrait",
        callType: "portrait",
        provider: "openrouter",
        modelName: "google/gemini-2.5-flash-image",
        status: "ok",
        estimatedCostMicrocents: estimateAiCallCostMicrocents({
          model: "google/gemini-2.5-flash-image",
          callType: "portrait",
          units: 1,
        }),
      })
      return Response.json({ imageUrl, cached: false, fallback: null })
    }

    await recordAiCall({
      userId,
      kind: "other",
      callType: "portrait",
      provider: "openrouter",
      modelName: "google/gemini-2.5-flash-image",
      status: "error",
      estimatedCostMicrocents: 0,
    })

    logger.warn("portrait_openrouter_failed", { key: key.slice(0, 32) })
    return Response.json({ imageUrl: null, cached: false, fallback: "silhouette" })
  } catch (error) {
    logger.error("portrait_generation_error", { err: String(error) })
    return Response.json({ imageUrl: null, cached: false, fallback: "silhouette" }, { status: 200 })
  }
}