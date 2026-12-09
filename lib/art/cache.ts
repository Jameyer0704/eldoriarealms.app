import "server-only"
import { db } from "@/lib/db/index"
import { generatedArt } from "@/lib/db/schema"
import { generateOpenRouterImage } from "@/lib/ai/openrouter-image"
import { eq } from "drizzle-orm"
import { logger } from "@/lib/logger"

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

async function normalizeImageUrl(imageUrl: string): Promise<{ bytes: Buffer; contentType: string } | null> {
  if (imageUrl.startsWith("data:image/")) {
    const match = imageUrl.match(/^data:(image\/[a-z+]+);base64,(.+)$/i)
    if (!match) return null
    return { contentType: match[1], bytes: Buffer.from(match[2], "base64") }
  }
  try {
    const res = await fetch(imageUrl, { signal: AbortSignal.timeout(30000) })
    if (!res.ok) return null
    const contentType = res.headers.get("content-type") ?? "image/webp"
    const bytes = Buffer.from(await res.arrayBuffer())
    return { bytes, contentType }
  } catch {
    return null
  }
}

/** Look up cached URL; on miss, generate once and persist forever. */
export async function getOrCreateGeneratedArt(assetKey: string, buildPrompt: () => string): Promise<string | null> {
  const [existing] = await db.select().from(generatedArt).where(eq(generatedArt.asset_key, assetKey)).limit(1)
  if (existing?.url) return existing.url

  const prompt = buildPrompt()
  const result = await generateOpenRouterImage(prompt)
  if (!result.imageUrl) {
    logger.warn("art_generation_failed", { assetKey, err: result.error })
    return null
  }

  let url = result.imageUrl
  const normalized = await normalizeImageUrl(result.imageUrl)
  if (normalized) {
    const blobUrl = await uploadToBlob(assetKey, normalized.bytes, normalized.contentType)
    if (blobUrl) url = blobUrl
  }

  try {
    await db
      .insert(generatedArt)
      .values({ asset_key: assetKey, url, model: result.model })
      .onConflictDoNothing()
  } catch (err) {
    logger.warn("art_cache_insert_failed", { assetKey, err: String(err) })
  }

  const [row] = await db.select().from(generatedArt).where(eq(generatedArt.asset_key, assetKey)).limit(1)
  return row?.url ?? url
}