import "server-only"
import { db } from "@/lib/db/index"
import { generatedArt } from "@/lib/db/schema"
import { generateOpenRouterImage } from "@/lib/ai/openrouter-image"
import { eq } from "drizzle-orm"
import { logger } from "@/lib/logger"
import { bytesFromStoredArtUrl } from "@/lib/art/stored-url"
import { isRetryableArtFailure, softenArtPrompt } from "@/lib/art/soften-prompt"
import { encodeArtWebp } from "@/lib/art/webp-encode"

async function uploadToBlob(assetKey: string, bytes: Buffer, contentType: string): Promise<string | null> {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim()
  if (!token) return null
  try {
    const { put } = await import("@vercel/blob")
    const pathname = `eldoria-art/${assetKey.replace(/[^a-z0-9._-]/gi, "_")}.webp`
    const blob = await put(pathname, bytes, {
      access: "public",
      contentType,
      addRandomSuffix: false,
      token,
    })
    return blob.url
  } catch (err) {
    logger.warn("art_blob_upload_failed", { assetKey, err: String(err) })
    return null
  }
}

async function generateAndPersist(assetKey: string, prompt: string): Promise<string | null> {
  let result = await generateOpenRouterImage(prompt)
  if (!result.imageUrl && isRetryableArtFailure(result.error, result.status)) {
    const soft = softenArtPrompt(prompt)
    logger.info("art_generation_retry", { assetKey, status: result.status, err: result.error })
    result = await generateOpenRouterImage(soft)
  }
  if (!result.imageUrl) {
    logger.warn("art_generation_failed", { assetKey, err: result.error, status: result.status })
    return null
  }

  let url = result.imageUrl
  const normalized = await bytesFromStoredArtUrl(result.imageUrl)
  if (normalized) {
    // Compress to WebP (<=1024px) before storing so the DB never holds multi-MB base64 PNGs.
    const webp = await encodeArtWebp(normalized.bytes)
    const storeBytes = webp ?? normalized.bytes
    const storeType = webp ? "image/webp" : normalized.contentType
    const blobUrl = await uploadToBlob(assetKey, storeBytes, storeType)
    url = blobUrl ?? `data:${storeType};base64,${storeBytes.toString("base64")}`
  }

  try {
    await db
      .insert(generatedArt)
      .values({ asset_key: assetKey, url, model: result.model })
      .onConflictDoUpdate({
        target: generatedArt.asset_key,
        set: { url, model: result.model },
      })
  } catch (err) {
    logger.warn("art_cache_insert_failed", { assetKey, err: String(err) })
  }

  const [row] = await db.select().from(generatedArt).where(eq(generatedArt.asset_key, assetKey)).limit(1)
  return row?.url ?? url
}

/** Read a cached art URL without generating. */
export async function peekGeneratedArt(assetKey: string): Promise<string | null> {
  const [existing] = await db.select().from(generatedArt).where(eq(generatedArt.asset_key, assetKey)).limit(1)
  return existing?.url ?? null
}

/** Look up cached URL; on miss, generate once and persist forever. */
export async function getOrCreateGeneratedArt(assetKey: string, buildPrompt: () => string): Promise<string | null> {
  const [existing] = await db.select().from(generatedArt).where(eq(generatedArt.asset_key, assetKey)).limit(1)
  if (existing?.url) return existing.url

  const prompt = buildPrompt()
  return generateAndPersist(assetKey, prompt)
}