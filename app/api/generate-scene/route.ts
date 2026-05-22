"use server"

import { generateText } from "ai"

export const maxDuration = 30

/**
 * Generates a scene image prompt from narration text, then uses the
 * Vercel AI Gateway image generation model to create a fantasy illustration.
 */
export async function POST(req: Request) {
  try {
    const { narration, location, characterClass } = await req.json()

    if (!narration) {
      return Response.json({ error: "No narration provided" }, { status: 400 })
    }

    // First, distill the narration into a compact image prompt
    const { text: imagePrompt } = await generateText({
      model: "openai/gpt-4.1-mini",
      system: `You are an art director for a D&D fantasy game.
Convert the given story narration into a concise image generation prompt (max 80 words).
Focus on: setting, atmosphere, key characters/monsters, lighting, mood.
Style: "epic fantasy digital painting, detailed, dramatic lighting, painterly style"
Do NOT include text, UI, or player stats. Only describe the visual scene.`,
      prompt: `Location: ${location || "Eldoria"}\nNarration: ${narration.slice(0, 600)}`,
      maxOutputTokens: 120,
    })

    // Use Vercel AI Gateway image model
    const response = await fetch(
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

    if (!response.ok) {
      const error = await response.text()
      console.error("[v0] Image generation failed:", error)
      return Response.json({ error: "Image generation failed" }, { status: 500 })
    }

    const data = await response.json()
    const imageUrl = data?.data?.[0]?.url

    if (!imageUrl) {
      return Response.json({ error: "No image URL returned" }, { status: 500 })
    }

    return Response.json({ imageUrl, prompt: imagePrompt })
  } catch (error) {
    console.error("[v0] Scene generation error:", error)
    return Response.json(
      { error: error instanceof Error ? error.message : "Failed to generate scene" },
      { status: 500 },
    )
  }
}
