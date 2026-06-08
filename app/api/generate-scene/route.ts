import { generateText } from "ai"
import { getModel, getXAIServicesKey, XAI_ENDPOINTS, XAI_MODELS } from "@/lib/ai/provider"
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
 * Generate a scene image using xAI Grok Imagine (primary) or DALL-E (fallback)
 */
export async function POST(req: Request) {
  try {
    const { narration, location, characterClass, matureMode = false }: ImageGenerationRequest = await req.json()

    if (!narration) {
      return Response.json({ error: "No narration provided" }, { status: 400 })
    }

    // Generate an optimized image prompt from the narration
    const { text: imagePrompt } = await generateText({
      model: getModel(),
      system: `You are an art director for a dark fantasy RPG game.
Convert the given story narration into a concise image generation prompt (max 100 words).
Focus on: setting, atmosphere, key characters/monsters, lighting, mood, action.
Style: "epic dark fantasy digital painting, detailed, dramatic lighting, painterly style, concept art quality"
${matureMode ? "This is for mature audiences. Include appropriate dark/violent themes if relevant to the scene." : "Keep content suitable for general audiences."}
Do NOT include text, UI elements, or player stats. Only describe the visual scene.`,
      prompt: `Location: ${location || "Eldoria"}\nCharacter Class: ${characterClass || "Adventurer"}\nNarration: ${narration.slice(0, 800)}`,
      maxOutputTokens: 150,
    })

    // Try xAI Grok Imagine first if configured with XAI_API_KEY
    const xaiServicesKey = getXAIServicesKey()
    if (xaiServicesKey) {
      try {
        console.log("[v0] Calling xAI Grok Imagine API:", XAI_ENDPOINTS.IMAGES)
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
          console.log("[v0] xAI image response:", JSON.stringify(xaiData).slice(0, 200))
          const imageUrl = xaiData?.data?.[0]?.url

          if (imageUrl) {
            console.log("[v0] xAI image success, URL:", imageUrl.slice(0, 50))
            return Response.json({
              imageUrl,
              prompt: imagePrompt,
            } satisfies ImageGenerationResponse)
          }
        } else {
          const errorText = await xaiResponse.text()
          logger.warn("image_xai_failed", { status: xaiResponse.status, err: errorText })
        }
      } catch (xaiError) {
        logger.warn("image_xai_error", { err: String(xaiError) })
      }
    } else {
      logger.warn("image_xai_key_missing", {})
    }

    // Fallback to DALL-E via OpenAI API
    const fallbackKey = process.env.OPENAI_API_KEY

    if (!fallbackKey) {
      return Response.json(
        { error: "Image generation not configured - please set XAI_API_KEY or OPENAI_API_KEY" },
        { status: 503 },
      )
    }

    const dalleResponse = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${fallbackKey}`,
      },
      body: JSON.stringify({
        model: "dall-e-3",
        prompt: `${imagePrompt}, epic fantasy RPG artwork, detailed digital painting, dramatic lighting, high quality`,
        n: 1,
        size: "1024x1024",
        quality: "standard",
      }),
    })

    if (!dalleResponse.ok) {
      const error = await dalleResponse.text()
      logger.error("image_dalle_failed", { err: error })
      return Response.json({ error: "Image generation failed" }, { status: 500 })
    }

    const dalleData = await dalleResponse.json()
    const imageUrl = dalleData?.data?.[0]?.url

    if (!imageUrl) {
      return Response.json({ error: "No image URL returned" }, { status: 500 })
    }

    return Response.json({
      imageUrl,
      prompt: imagePrompt,
    } satisfies ImageGenerationResponse)
  } catch (error) {
    logger.error("image_generation_error", { err: String(error) })
    return Response.json(
      { error: error instanceof Error ? error.message : "Failed to generate scene" },
      { status: 500 },
    )
  }
}
