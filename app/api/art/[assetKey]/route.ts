import { getOrCreateGeneratedArt } from "@/lib/art/cache"
import {
  archetypeArtPrompt,
  landingHeroPrompt,
  npcPortraitPrompt,
  regionBackgroundPrompt,
} from "@/lib/art/direction"
import { parseArtAssetKey } from "@/lib/art/keys"
import { npcDefinitionById } from "@/lib/world/npc-cast"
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

  const buildPrompt = () => {
    if (key === "landing.hero") return landingHeroPrompt()
    if (key.startsWith("archetype.")) {
      const id = key.slice("archetype.".length)
      const title = id.replace(/_/g, " ")
      return archetypeArtPrompt(id, title)
    }
    if (key.startsWith("region.")) {
      const id = key.slice("region.".length)
      const name = id.replace(/_/g, " ")
      return regionBackgroundPrompt(id, name)
    }
    const npcId = key.slice("npc.".length)
    const def = npcDefinitionById(npcId)
    return npcPortraitPrompt(npcId, def?.name ?? npcId, def?.role ?? "fantasy npc")
  }

  const url = await getOrCreateGeneratedArt(key, buildPrompt)
  if (!url) {
    return Response.json({ error: "Art unavailable" }, { status: 503 })
  }

  return Response.json({ url, key }, { headers: { "Cache-Control": "public, max-age=31536000, immutable" } })
}