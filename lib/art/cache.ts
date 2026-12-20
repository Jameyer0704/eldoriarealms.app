import "server-only"
import { db } from "@/lib/db/index"
import { generatedArt } from "@/lib/db/schema"
import { generateOpenRouterImage } from "@/lib/ai/openrouter-image"
import { eq, inArray, sql } from "drizzle-orm"
import { logger } from "@/lib/logger"
import { bytesFromStoredArtUrl } from "@/lib/art/stored-url"
import { isRetryableArtFailure, softenArtPrompt } from "@/lib/art/soften-prompt"
import { encodeArtWebpAtQuality } from "@/lib/art/webp-encode"
import { ART_INLINE_MAX_BYTES, ART_WEBP_QUALITY_STEPS, planStalePrune } from "@/lib/art/bloat-guard"
import { putArtObject } from "@/lib/art/object-storage"

async function pruneInlineArtFootprint(): Promise<void> {
  const result = await db.execute(sql`
    select asset_key, octet_length(url)::int as bytes, created_at
    from generated_art
    where url like 'data:%'
  `)
  const rows = result.rows as {
    asset_key: string
    bytes: number | string
    created_at: Date | string
  }[]
  const footprints = rows.map((row) => ({
    assetKey: row.asset_key,
    byteSize: Number(row.bytes),
    createdAt: new Date(row.created_at).getTime(),
  }))
  const keys = planStalePrune(footprints)
  if (keys.length === 0) return
  await db.delete(generatedArt).where(inArray(generatedArt.asset_key, keys))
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
  let insertedInline = false

  if (normalized) {
    let webp: Buffer | null = null
    for (const quality of ART_WEBP_QUALITY_STEPS) {
      const candidate = await encodeArtWebpAtQuality(normalized.bytes, quality)
      if (!candidate) continue
      webp = candidate
      if (candidate.byteLength <= ART_INLINE_MAX_BYTES) break
    }

    if (!webp) {
      logger.info("art_inline_skipped", { assetKey, reason: "webp_encode_failed" })
      return result.imageUrl
    }

    const remoteUrl = await putArtObject(assetKey, webp, "image/webp")
    if (remoteUrl) {
      url = remoteUrl
    } else if (webp.byteLength <= ART_INLINE_MAX_BYTES) {
      url = `data:image/webp;base64,${webp.toString("base64")}`
    } else {
      logger.info("art_inline_skipped", { assetKey, bytes: webp.byteLength })
      return result.imageUrl
    }
  }

  const shouldPersist = normalized && (url.startsWith("http") || url.startsWith("data:"))
  if (!shouldPersist) {
    return url
  }

  try {
    await db
      .insert(generatedArt)
      .values({ asset_key: assetKey, url, model: result.model })
      .onConflictDoUpdate({
        target: generatedArt.asset_key,
        set: { url, model: result.model },
      })
    if (url.startsWith("data:")) {
      insertedInline = true
    }
  } catch (err) {
    logger.warn("art_cache_insert_failed", { assetKey, err: String(err) })
  }

  if (insertedInline) {
    try {
      await pruneInlineArtFootprint()
    } catch (err) {
      logger.warn("art_inline_prune_failed", { assetKey, err: String(err) })
    }
  }

  const [row] = await db.select().from(generatedArt).where(eq(generatedArt.asset_key, assetKey)).limit(1)
  return row?.url ?? url
}

/** Persist a finished art URL without calling image providers (scene mock pipeline). */
export async function persistGeneratedArtUrl(
  assetKey: string,
  url: string,
  model: string,
): Promise<void> {
  try {
    await db
      .insert(generatedArt)
      .values({ asset_key: assetKey, url, model })
      .onConflictDoUpdate({
        target: generatedArt.asset_key,
        set: { url, model },
      })
  } catch (err) {
    logger.warn("art_cache_insert_failed", { assetKey, err: String(err) })
  }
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