import { getOrCreateGeneratedArt } from "@/lib/art/cache"
import { artPromptForKey } from "@/lib/art/manifest"
import { parseArtAssetKey } from "@/lib/art/keys"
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

  const url = await getOrCreateGeneratedArt(key, () => prompt)
  if (!url) {
    return Response.json({ error: "Art unavailable" }, { status: 503 })
  }

  return Response.json({ url, key }, { headers: { "Cache-Control": "public, max-age=31536000, immutable" } })
}