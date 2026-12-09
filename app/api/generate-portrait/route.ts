import { generateOpenRouterImage } from "@/lib/ai/openrouter-image"
import { hasOpenRouter } from "@/lib/ai/provider"
import type { CharacterGender } from "@/lib/game/character-meta"
import { formatGenderForPortrait } from "@/lib/game/character-meta"
import { getUserId } from "@/lib/auth"
import { mediaAllowance } from "@/lib/billing/media-quota"
import { tierHasFeature } from "@/lib/billing/plans"
import { getUserTier, recordAiCall } from "@/lib/billing/quota"
import { rejectCrossOrigin } from "@/lib/security/origin"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { logger } from "@/lib/logger"

export const maxDuration = 60

interface PortraitRequest {
  gender?: CharacterGender
  archetypeTitle?: string
  characterClass?: string
  characterRace?: string
  hair?: string
  eyes?: string
  skinTone?: string
  style?: string
  palette?: string
  name?: string
}

export async function POST(req: Request) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin

  try {
    const {
      gender,
      archetypeTitle,
      characterClass,
      characterRace,
      hair,
      eyes,
      skinTone,
      style,
      palette,
      name,
    }: PortraitRequest = await req.json()

    if (!hasOpenRouter()) {
      return Response.json(
        { error: "Portrait preview is not configured.", code: "AI_NOT_CONFIGURED" },
        { status: 503 },
      )
    }

    const userId = await getUserId()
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

    const look = [
      name && `${name},`,
      archetypeTitle,
      characterRace && `${characterRace}`,
      characterClass && `${characterClass}`,
      hair && `${hair} hair`,
      eyes && `${eyes} eyes`,
      skinTone && `${skinTone} skin`,
      style && `wearing ${style.toLowerCase()}`,
      palette && `${palette} color palette`,
    ]
      .filter(Boolean)
      .join(", ")

    const genderFrame = formatGenderForPortrait({
      gender: gender ?? "woman",
      pronouns: "",
      hair: hair ?? "",
      eyes: eyes ?? "",
      style: style ?? "",
      archetypeTitle: archetypeTitle ?? "",
    })
    const painted = `${genderFrame}, head and shoulders, soft jewel tones, painterly book-cover quality, warm candlelight, elegant expression, neutral blurred background, ${look}`

    const imageResult = await generateOpenRouterImage(painted)
    if (imageResult.imageUrl) {
      await recordAiCall({ userId, kind: "portrait", modelName: imageResult.model })
      return Response.json({ imageUrl: imageResult.imageUrl })
    }

    logger.warn("portrait_openrouter_failed", {
      status: imageResult.status,
      err: imageResult.error?.slice(0, 200),
    })
    return Response.json({ error: "Could not paint your portrait right now." }, { status: 503 })
  } catch (error) {
    logger.error("portrait_generation_error", { err: String(error) })
    return Response.json({ error: "Portrait preview failed" }, { status: 500 })
  }
}