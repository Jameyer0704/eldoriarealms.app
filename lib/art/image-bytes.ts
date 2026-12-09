import "server-only"
import { logger } from "@/lib/logger"
import { getOrCreateGeneratedArt } from "@/lib/art/cache"
import { bytesFromStoredArtUrl } from "@/lib/art/stored-url"

export const ART_MAX_EDGE_PX = 1024

const CACHE_CONTROL = "public, max-age=31536000, immutable"

export function artImageCacheHeaders(contentType: string): HeadersInit {
  return {
    "Content-Type": contentType,
    "Cache-Control": CACHE_CONTROL,
  }
}

type SharpConstructor = typeof import("sharp")

async function loadSharp(): Promise<SharpConstructor | null> {
  try {
    const mod = (await import("sharp")) as SharpConstructor & { default?: SharpConstructor }
    return mod.default ?? mod
  } catch {
    return null
  }
}

/** Resize to max edge and WebP when sharp is available; otherwise return source bytes. */
export async function optimizeArtBytesForDelivery(
  bytes: Buffer,
  inputContentType?: string,
): Promise<{ bytes: Buffer; contentType: string }> {
  const sharp = await loadSharp()
  if (sharp) {
    try {
      const out = await sharp(bytes)
        .rotate()
        .resize({
          width: ART_MAX_EDGE_PX,
          height: ART_MAX_EDGE_PX,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 82, effort: 4 })
        .toBuffer()
      return { bytes: out, contentType: "image/webp" }
    } catch (err) {
      logger.warn("art_sharp_optimize_failed", { err: String(err) })
    }
  }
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