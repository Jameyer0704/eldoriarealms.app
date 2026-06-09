import { generateText } from "ai"
import { createXai } from "@ai-sdk/xai"
import { getXAIServicesKey, XAI_ENDPOINTS, XAI_MODELS } from "@/lib/ai/provider"
import { logger } from "@/lib/logger"

export const maxDuration = 60

interface ImageGenerationRequest {
  narration: string
  location?: string
  characterClass?: string
  matureMode?: boolean
}

interface ImageGenerationResponse {
  imageUrl: string
  prompt: string
}

/**
 * Generate a scene image using xAI Grok Imagine (direct xAI API, no gateway)
 */
export async function POST(req: Request) {
  try {
    const { narration, location, characterClass, matureMode = false }: ImageGenerationRequest = await req.json()

    if (!narration) {
      return Response.json({ error: "No narration provided" }, { status: 400 })
    }

    const xaiServicesKey = getXAIServicesKey()

    if (!xaiServicesKey) {
      logger.warn("image_xai_key_missing", {})
      return Response.json({ error: "Image generation not configured - please set XAI_API_KEY" }, { status: 503 })
    }

    // Build an xAI model instance directly (no Vercel AI Gateway)
    const xai = createXai({ apiKey: xaiServicesKey })

    // Generate an optimized image prompt from the narration
    const { text: imagePrompt } = await generateText({
      model: xai("grok-3-fast"),
      system: `You are an art director for a dark fantasy RPG game.
Convert the given story narration into a concise image generation prompt (max 100 words).
Focus on: setting, atmosphere, key characters/monsters, lighting, mood, action.
Style: "epic dark fantasy digital painting, detailed, dramatic lighting, painterly style, concept art quality"
${matureMode ? "This is for mature audiences. Include appropriate dark/violent themes if relevant to the scene." : "Keep content suitable for general audiences."}
Do NOT include text, UI elements, or player stats. Only describe the visual scene.`,
      prompt: `Location: ${location || "Eldoria"}\nCharacter Class: ${characterClass || "Adventurer"}\nNarration: ${narration.slice(0, 800)}`,
      maxOutputTokens: 150,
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
    return Response.json(
      { error: error instanceof Error ? error.message : "Failed to generate scene" },
      { status: 500 },
    )
  }
}
