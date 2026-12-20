import type { ImageArtTier } from "@/lib/ai/mature-images"

/** Lyra provisional targets (config only until providers are wired). */
export const SCENE_IMAGE_MODEL_PG13 = "nano-banana-2.1" as const
export const SCENE_IMAGE_MODEL_STEAMY = "flux.2-pro" as const

export function resolveSceneImageModel(tier: ImageArtTier): string {
  return tier === "steamy" ? SCENE_IMAGE_MODEL_STEAMY : SCENE_IMAGE_MODEL_PG13
}