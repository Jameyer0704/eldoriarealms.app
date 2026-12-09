import "server-only"
import { getOrCreateGeneratedArt } from "@/lib/art/cache"
import { bytesFromStoredArtUrl } from "@/lib/art/stored-url"
import { encodeArtWebp } from "@/lib/art/webp-encode"

export { ART_MAX_EDGE_PX } from "@/lib/art/webp-encode"

const CACHE_CONTROL = "public, max-age=31536000, immutable"

export function artImageCacheHeaders(contentType: string): HeadersInit {
  return {
    "Content-Type": contentType,
    "Cache-Control": CACHE_CONTROL,
  }
}

/** Resize to max edge and WebP when sharp is available; otherwise return source bytes. */
export async function optimizeArtBytesForDelivery(
  bytes: Buffer,
  inputContentType?: string,
): Promise<{ bytes: Buffer; contentType: string }> {
  const out = await encodeArtWebp(bytes)
  if (out) return { bytes: out, contentType: "image/webp" }
  const contentType = inputContentType?.startsWith("image/") ? inputContentType : "image/png"
  return { bytes, contentType }
}

/** Resolve cached/generated art to deliverable image bytes (DB url unchanged). */
export async function getArtImagePayload(
  assetKey: string,
  buildPrompt: () => string,
): Promise<{ bytes: Buffer; contentType: string } | null> {
  const url = await getOrCreateGeneratedArt(assetKey, buildPrompt)
  if (!url) return null
  const source = await bytesFromStoredArtUrl(url)
  if (!source) return null
  return optimizeArtBytesForDelivery(source.bytes, source.contentType)
}