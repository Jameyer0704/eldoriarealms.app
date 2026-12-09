import { artPromptForKey } from "@/lib/art/manifest"
import { parseArtAssetKey } from "@/lib/art/keys"
import { artImageCacheHeaders, getArtImagePayload } from "@/lib/art/image-bytes"
import { rejectCrossOrigin } from "@/lib/security/origin"

export const maxDuration = 120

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

  const payload = await getArtImagePayload(key, () => prompt)
  if (!payload) {
    return Response.json({ error: "Art unavailable" }, { status: 503 })
  }

  return new Response(new Uint8Array(payload.bytes), {
    status: 200,
    headers: artImageCacheHeaders(payload.contentType),
  })
}