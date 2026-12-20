import { artPromptForKey } from "@/lib/art/manifest"
import { parseArtAssetKey } from "@/lib/art/keys"
import { peekGeneratedArt } from "@/lib/art/cache"
import {
  artEntityTag,
  artImageCacheHeaders,
  getArtImagePayload,
  optimizeArtBytesForDelivery,
} from "@/lib/art/image-bytes"
import { bytesFromStoredArtUrl } from "@/lib/art/stored-url"
import {
  ANON_LIBRARY_ART_DAILY_CAP,
  LIBRARY_ART_DAILY_CAP,
  libraryArtGenerationAllowed,
} from "@/lib/art/generation-budget"
import { estimateAiCallCostMicrocents } from "@/lib/billing/ai-cost-rates"
import { recordAiCall } from "@/lib/billing/quota"
import { evaluateSpendBreaker } from "@/lib/billing/spend-breaker"
import { dayStartUtc } from "@/lib/billing/quota-math"
import { getAuthSession, isAdultUserId } from "@/lib/auth"
import { rejectCrossOrigin } from "@/lib/security/origin"
import { db } from "@/lib/db/index"
import { aiAuditLog } from "@/lib/db/schema"
import { and, eq, gte, isNull, sql } from "drizzle-orm"
import { readStaticArtForKey } from "@/lib/art/static-art"

export const maxDuration = 120

const LIBRARY_ART_MODEL = "google/gemini-2.5-flash-image"

async function countLibraryArtToday(userId: string | null): Promise<number> {
  const since = dayStartUtc()
  const conditions = [
    eq(aiAuditLog.kind, "library_art"),
    gte(aiAuditLog.created_at, since),
  ]
  if (userId) {
    conditions.push(eq(aiAuditLog.user_id, userId))
  } else {
    conditions.push(isNull(aiAuditLog.user_id))
  }
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(aiAuditLog)
    .where(and(...conditions))
  return row?.count ?? 0
}

function ifNoneMatchMatches(req: Request, etag: string): boolean {
  const header = req.headers.get("if-none-match")
  if (!header) return false
  return header.split(",").some((part) => part.trim() === etag)
}

async function serveArtBytes(
  req: Request,
  payload: { bytes: Buffer; contentType: string },
  immutable: boolean,
): Promise<Response> {
  const headers = artImageCacheHeaders(payload.contentType, payload.bytes, immutable)
  if (immutable && ifNoneMatchMatches(req, artEntityTag(payload.bytes))) {
    return new Response(null, { status: 304, headers })
  }
  return new Response(new Uint8Array(payload.bytes), { status: 200, headers })
}

/** Cached, generated, or static library art as image bytes. */
async function serveStaticLibraryArt(req: Request, key: string): Promise<Response> {
  const source = await readStaticArtForKey(key)
  if (!source) {
    return Response.json({ error: "Art unavailable" }, { status: 503 })
  }
  const payload = await optimizeArtBytesForDelivery(source.bytes, source.contentType)
  return serveArtBytes(req, payload, true)
}

async function signedInAdultMayGenerate(userId: string): Promise<boolean> {
  try {
    return await isAdultUserId(userId)
  } catch {
    return false
  }
}

export async function GET(req: Request, ctx: { params: Promise<{ assetKey: string }> }) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin

  const { assetKey: rawKey } = await ctx.params
  const key = parseArtAssetKey(rawKey)
  if (!key) {
    return Response.json({ error: "Invalid asset key" }, { status: 400 })
  }

  const prompt = artPromptForKey(key)
  if (!prompt) {
    return Response.json({ error: "Unknown asset key" }, { status: 404 })
  }

  const cachedUrl = await peekGeneratedArt(key)
  if (cachedUrl) {
    const source = await bytesFromStoredArtUrl(cachedUrl)
    if (!source) {
      return Response.json({ error: "Art unavailable" }, { status: 503 })
    }
    const payload = await optimizeArtBytesForDelivery(source.bytes, source.contentType)
    const headers = artImageCacheHeaders(payload.contentType, payload.bytes, true)
    if (ifNoneMatchMatches(req, artEntityTag(payload.bytes))) {
      return new Response(null, { status: 304, headers })
    }
    return new Response(new Uint8Array(payload.bytes), { status: 200, headers })
  }

  const secret = process.env.ART_WARM_SECRET?.trim() ?? ""
  const warmHeader = req.headers.get("x-eldoria-art-warm") ?? ""
  const warm = secret.length > 0 && warmHeader === secret

  let userId: string | null = null
  if (!warm) {
    const authSession = await getAuthSession()
    if (!authSession?.user?.id) {
      return Response.json({ error: "Sign in required", code: "AUTH_REQUIRED" }, { status: 401 })
    }
    userId = authSession.user.id
    // Under-18 and unknown-age accounts get static/cached art only.
    if (!(await signedInAdultMayGenerate(userId))) {
      return serveStaticLibraryArt(req, key)
    }
    const used = await countLibraryArtToday(userId)
    const cap = LIBRARY_ART_DAILY_CAP
    if (!libraryArtGenerationAllowed({ used, cap })) {
      return Response.json(
        { error: "Art generation limit reached", code: "ART_BUDGET" },
        { status: 429 },
      )
    }
  }

  const breaker = await evaluateSpendBreaker({
    tier: "free",
    exemptFromFreePool: warm,
    inFlightFollowUp: false,
  })
  if (!breaker.allowed && breaker.code) {
    return Response.json({ error: breaker.playerMessage, code: breaker.code }, { status: 429 })
  }

  const payload = await getArtImagePayload(key, () => prompt)

  if (payload) {
    await recordAiCall({
      userId: userId ?? null,
      kind: "library_art",
      callType: "scene_art",
      provider: "openrouter",
      modelName: LIBRARY_ART_MODEL,
      status: "ok",
      estimatedCostMicrocents: estimateAiCallCostMicrocents({
        model: LIBRARY_ART_MODEL,
        callType: "scene_art",
        units: 1,
      }),
    })
  } else {
    await recordAiCall({
      userId: userId ?? null,
      kind: "library_art",
      callType: "scene_art",
      provider: "openrouter",
      modelName: LIBRARY_ART_MODEL,
      status: "error",
      estimatedCostMicrocents: 0,
    })
  }

  if (!payload) {
    return Response.json({ error: "Art unavailable" }, { status: 503 })
  }

  return serveArtBytes(req, payload, payload.immutable)
}
