"use server"

import { generateText } from "ai"
import { getModel, hasXAI, XAI_ENDPOINTS } from "@/lib/ai/provider"

export const maxDuration = 60

interface ImageGenerationRequest {
  narration: string
  location?: string
  characterClass?: string
  matureMode?: boolean // Enable NSFW/mature content
}

interface ImageGenerationResponse {
  imageUrl: string
  prompt: string
  usedFallback: boolean
}

/**
 * Generate a scene image using xAI Aurora (primary) or DALL-E (fallback)
 * Supports mature/NSFW mode when enabled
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
${matureMode ? "This is for mature audiences. Include appropriate dark/violent/sensual themes if relevant to the scene." : "Keep content suitable for general audiences."}
Do NOT include text, UI elements, or player stats. Only describe the visual scene.`,
      prompt: `Location: ${location || "Eldoria"}\nCharacter Class: ${characterClass || "Adventurer"}\nNarration: ${narration.slice(0, 800)}`,
      maxOutputTokens: 150,
    })

    let imageUrl: string
    let usedFallback = false

    // Try xAI Aurora first (supports mature content)
    if (hasXAI()) {
      try {
        const xaiResponse = await fetch(XAI_ENDPOINTS.IMAGES, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.XAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: "aurora", // xAI's image generation model
            prompt: `${imagePrompt}, epic dark fantasy RPG artwork, detailed digital painting, dramatic cinematic lighting, high quality concept art`,
            n: 1,
            size: "1024x1024",
            // Aurora supports mature content when explicitly requested
            ...(matureMode && { content_filter: "none" }),
          }),
        })

        if (xaiResponse.ok) {
          const xaiData = await xaiResponse.json()
          imageUrl = xaiData?.data?.[0]?.url
          
          if (imageUrl) {
            return Response.json({ 
              imageUrl, 
              prompt: imagePrompt, 
              usedFallback: false 
            } satisfies ImageGenerationResponse)
          }
        } else {
          const errorText = await xaiResponse.text()
          console.warn("[Image] xAI Aurora failed:", errorText)
        }
      } catch (xaiError) {
        console.warn("[Image] xAI Aurora error:", xaiError)
      }
    }

    // Fallback to Vercel AI Gateway / DALL-E
    usedFallback = true
    const gatewayResponse = await fetch(
      "https://ai-gateway.vercel.sh/v1/images/generate",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.AI_GATEWAY_API_KEY || ""}`,
        },
        body: JSON.stringify({
          model: "openai/dall-e-3",
          prompt: `${imagePrompt}, epic fantasy RPG artwork, detailed digital painting, dramatic lighting, high quality`,
          n: 1,
          size: "1024x1024",
          quality: "standard",
        }),
      },
    )

    if (!gatewayResponse.ok) {
      const error = await gatewayResponse.text()
      console.error("[Image] Gateway fallback failed:", error)
      return Response.json({ error: "Image generation failed" }, { status: 500 })
    }

    const gatewayData = await gatewayResponse.json()
    imageUrl = gatewayData?.data?.[0]?.url

    if (!imageUrl) {
      return Response.json({ error: "No image URL returned" }, { status: 500 })
    }

    return Response.json({ 
      imageUrl, 
      prompt: imagePrompt, 
      usedFallback 
    } satisfies ImageGenerationResponse)
    
  } catch (error) {
    console.error("[Image] Generation error:", error)
    return Response.json(
      { error: error instanceof Error ? error.message : "Failed to generate scene" },
      { status: 500 },
    )
  }
}
