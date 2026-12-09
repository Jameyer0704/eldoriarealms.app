/** Pull a picture URL out of an OpenRouter image-model chat response. */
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
  if (Array.isArray(content)) {
    for (const part of content) {
      if (!part || typeof part !== "object") continue
      const url =
        (part as { image_url?: { url?: string } }).image_url?.url ??
        (part as { url?: string }).url
      if (typeof url === "string" && url) return url
    }
  }
  return null
}
