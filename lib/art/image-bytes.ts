import "server-only"
import { createHash } from "node:crypto"
import { getOrCreateGeneratedArt, peekGeneratedArt } from "@/lib/art/cache"
import { bytesFromStoredArtUrl } from "@/lib/art/stored-url"
import { encodeArtWebp } from "@/lib/art/webp-encode"

export { ART_MAX_EDGE_PX } from "@/lib/art/webp-encode"

export function artEntityTag(bytes: Buffer): string {
  const hex = createHash("sha256").update(bytes).digest("hex")
  return `"${hex}"`
}

export function artImageCacheHeaders(
  contentType: string,
  bytes: Buffer,
  immutable: boolean,
): HeadersInit {
  const etag = artEntityTag(bytes)
  return {
    "Content-Type": contentType,
    "Cache-Control": immutable ? "public, max-age=31536000, immutable" : "private, max-age=3600",
    ETag: etag,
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
): Promise<{ bytes: Buffer; contentType: string; immutable: boolean } | null> {
  const url = await getOrCreateGeneratedArt(assetKey, buildPrompt)
  if (!url) return null
  const stored = await peekGeneratedArt(assetKey)
  const immutable = Boolean(stored)
  const source = await bytesFromStoredArtUrl(url)
  if (!source) return null
  const optimized = await optimizeArtBytesForDelivery(source.bytes, source.contentType)
  return { ...optimized, immutable }
}