import "server-only"

import { peekGeneratedArt, persistGeneratedArtUrl } from "@/lib/art/cache"
import type { ImageArtTier } from "@/lib/ai/mature-images"
import { resolveSceneImageModel } from "@/lib/ai/scene-image-models"

const MOCK_PORTRAIT_URL = "/images/eldoria/portraits/portrait-ysra-venn-neutral.webp"

/** Cache-only portrait/scene mock (no OpenRouter). */
export async function getOrCreateMockTieredArt(
  assetKey: string,
  tier: ImageArtTier,
): Promise<string> {
  const existing = await peekGeneratedArt(assetKey)
  if (existing) return existing
  const model = resolveSceneImageModel(tier)
  await persistGeneratedArtUrl(assetKey, MOCK_PORTRAIT_URL, model)
  return MOCK_PORTRAIT_URL
}