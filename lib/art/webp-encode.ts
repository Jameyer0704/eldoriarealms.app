import { logger } from "@/lib/logger"

export const ART_MAX_EDGE_PX = 1024
export const ART_WEBP_QUALITY = 80

type SharpConstructor = typeof import("sharp")

async function loadSharp(): Promise<SharpConstructor | null> {
  try {
    const mod = (await import("sharp")) as SharpConstructor & { default?: SharpConstructor }
    return mod.default ?? mod
  } catch {
    return null
  }
}

/** Resize to max edge and encode WebP at the given quality. Returns null if sharp is unavailable or fails. */
export async function encodeArtWebpAtQuality(bytes: Buffer, quality: number): Promise<Buffer | null> {
  const sharp = await loadSharp()
  if (!sharp) return null
  try {
    return await sharp(bytes)
      .rotate()
      .resize({
        width: ART_MAX_EDGE_PX,
        height: ART_MAX_EDGE_PX,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality, effort: 4 })
      .toBuffer()
  } catch (err) {
    logger.warn("art_webp_encode_failed", { err: String(err), quality })
    return null
  }
}

/** Resize to max edge and encode WebP. Returns null if sharp is unavailable or fails. */
export async function encodeArtWebp(bytes: Buffer): Promise<Buffer | null> {
  return encodeArtWebpAtQuality(bytes, ART_WEBP_QUALITY)
}