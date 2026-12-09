import "server-only"

/** Decode a row from `generated_art.url` — data URL, https blob, or remote URL. */
export async function bytesFromStoredArtUrl(
  imageUrl: string,
): Promise<{ bytes: Buffer; contentType: string } | null> {
  if (imageUrl.startsWith("data:image/")) {
    const match = imageUrl.match(/^data:(image\/[a-z+]+);base64,(.+)$/i)
    if (!match) return null
    return { contentType: match[1], bytes: Buffer.from(match[2], "base64") }
  }
  try {
    const res = await fetch(imageUrl, { signal: AbortSignal.timeout(45000) })
    if (!res.ok) return null
    const contentType = res.headers.get("content-type")?.split(";")[0]?.trim() ?? "image/png"
    const bytes = Buffer.from(await res.arrayBuffer())
    return { bytes, contentType }
  } catch {
    return null
  }
}