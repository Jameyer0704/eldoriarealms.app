import { OPENROUTER_BASE_URL, getOpenRouterImageModelId, hasOpenRouter } from "@/lib/ai/provider"

const DATA_URL_RE = /(data:image\/[a-zA-Z+]+;base64,[A-Za-z0-9+/=]+)/

/** Pull a picture URL (https or data:) out of an OpenRouter image-model chat response. */
export function extractOpenRouterImageUrl(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null
  const choices = (payload as { choices?: unknown }).choices
  if (!Array.isArray(choices) || !choices[0] || typeof choices[0] !== "object") return null
  const message = (choices[0] as { message?: unknown }).message
  if (!message || typeof message !== "object") return null

  const images = (message as { images?: unknown }).images
  if (Array.isArray(images)) {
    for (const image of images) {
      if (!image || typeof image !== "object") continue
      const nested = (image as { image_url?: { url?: string }; url?: string }).image_url?.url
      const direct = (image as { url?: string }).url
      if (typeof nested === "string" && nested) return nested
      if (typeof direct === "string" && direct) return direct
    }
  }

  const content = (message as { content?: unknown }).content
  if (typeof content === "string") {
    const dataMatch = content.match(DATA_URL_RE)
    if (dataMatch?.[1]) return dataMatch[1]
    if (content.startsWith("data:image/")) return content.trim()
  }
  if (Array.isArray(content)) {
    for (const part of content) {
      if (!part || typeof part !== "object") continue
      if ((part as { type?: string }).type === "image_url") {
        const url = (part as { image_url?: { url?: string } }).image_url?.url
        if (typeof url === "string" && url) return url
      }
      const url =
        (part as { image_url?: { url?: string } }).image_url?.url ?? (part as { url?: string }).url
      if (typeof url === "string" && url) return url
      const text = (part as { text?: string }).text
      if (typeof text === "string") {
        const dataMatch = text.match(DATA_URL_RE)
        if (dataMatch?.[1]) return dataMatch[1]
      }
    }
  }
  return null
}

/** Primary scene/portrait art via OpenRouter (Gemini Flash Image by default). */
export async function generateOpenRouterImage(prompt: string): Promise<{
  imageUrl: string | null
  model: string
  status?: number
  error?: string
}> {
  const model = getOpenRouterImageModelId()
  if (!hasOpenRouter()) {
    return { imageUrl: null, model, error: "OPENROUTER_NOT_CONFIGURED" }
  }

  const response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "HTTP-Referer": process.env.BETTER_AUTH_URL || "http://localhost:3000",
      "X-Title": "Eldoria",
    },
    signal: AbortSignal.timeout(90_000),
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      modalities: ["image", "text"],
    }),
  })

  if (!response.ok) {
    const error = (await response.text()).slice(0, 300)
    return { imageUrl: null, model, status: response.status, error }
  }

  const payload = await response.json()
  const imageUrl = extractOpenRouterImageUrl(payload)
  if (!imageUrl) {
    return { imageUrl: null, model, error: "empty_image" }
  }
  return { imageUrl, model }
}