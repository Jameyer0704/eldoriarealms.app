import "server-only"
import { logger } from "@/lib/logger"

export type ArtStorageMode = "vercel_blob" | "supabase" | "postgres"

function safeAssetPath(assetKey: string): string {
  return assetKey.replace(/[^a-z0-9._-]/gi, "_")
}

export function resolveArtStorageMode(env: {
  blobToken?: string
  supabaseUrl?: string
  supabaseKey?: string
  supabaseBucket?: string
}): ArtStorageMode {
  if (env.blobToken?.trim()) return "vercel_blob"
  if (env.supabaseUrl?.trim() && env.supabaseKey?.trim() && env.supabaseBucket?.trim()) return "supabase"
  return "postgres"
}

function readEnv() {
  return {
    blobToken: process.env.BLOB_READ_WRITE_TOKEN,
    supabaseUrl: process.env.SUPABASE_URL,
    supabaseKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    supabaseBucket: process.env.SUPABASE_ART_BUCKET,
  }
}

async function uploadVercelBlob(assetKey: string, bytes: Buffer, contentType: string): Promise<string | null> {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim()
  if (!token) return null
  try {
    const { put } = await import("@vercel/blob")
    const pathname = `eldoria-art/${safeAssetPath(assetKey)}.webp`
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

async function uploadSupabase(assetKey: string, bytes: Buffer, contentType: string): Promise<string | null> {
  const base = process.env.SUPABASE_URL?.trim()
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  const bucket = process.env.SUPABASE_ART_BUCKET?.trim()
  if (!base || !key || !bucket) return null

  const objectPath = `${safeAssetPath(assetKey)}.webp`
  const url = `${base.replace(/\/$/, "")}/storage/v1/object/${bucket}/${objectPath}`
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": contentType,
        "x-upsert": "true",
      },
      body: new Uint8Array(bytes),
      signal: AbortSignal.timeout(20_000),
    })
    if (!res.ok) {
      logger.warn("art_supabase_upload_failed", { assetKey, status: res.status })
      return null
    }
    return `${base.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${objectPath}`
  } catch (err) {
    logger.warn("art_supabase_upload_failed", { assetKey, err: String(err) })
    return null
  }
}

/** Upload art bytes to Blob or Supabase when configured; postgres mode returns null. */
export async function putArtObject(
  assetKey: string,
  bytes: Buffer,
  contentType: string,
): Promise<string | null> {
  const env = readEnv()
  const mode = resolveArtStorageMode(env)
  if (mode === "postgres") return null

  if (mode === "vercel_blob") {
    const blobUrl = await uploadVercelBlob(assetKey, bytes, contentType)
    if (blobUrl) return blobUrl
    const hasSupabase =
      env.supabaseUrl?.trim() && env.supabaseKey?.trim() && env.supabaseBucket?.trim()
    if (hasSupabase) return uploadSupabase(assetKey, bytes, contentType)
    return null
  }

  return uploadSupabase(assetKey, bytes, contentType)
}