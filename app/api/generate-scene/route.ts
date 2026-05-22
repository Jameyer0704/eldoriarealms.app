import { generateText } from "ai"
import { getModel } from "@/lib/ai/provider"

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
 * Generate a scene image using DALL-E via Vercel AI Gateway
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

    // Use OpenAI DALL-E for image generation
    const apiKey = process.env.OPENAI_API_KEY || process.env.AI_GATEWAY_API_KEY
    
    if (!apiKey) {
      return Response.json({ error: "Image generation not configured - missing API key" }, { status: 503 })
    }

    const dalleResponse = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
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
      console.error("[Image] DALL-E failed:", error)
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
    console.error("[Image] Generation error:", error)
    return Response.json(
      { error: error instanceof Error ? error.message : "Failed to generate scene" },
      { status: 500 },
    )
  }
}
