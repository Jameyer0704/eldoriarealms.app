import type { SceneImageCache } from "@/lib/scene/cache"
import { sceneCacheKey } from "@/lib/scene/cache"
import { buildScenePrompt } from "@/lib/scene/prompt-builder"
import type { ReferenceSheet } from "@/lib/scene/reference-sheets"
import type { SceneSpec } from "@/lib/scene/types"
import {
  buildVisionCorrectiveClause,
  sceneVisionCheckPasses,
  type SceneVisionAdapter,
  type SceneVisionCheckResult,
} from "@/lib/scene/vision-check"

export type ScenePipelinePhase =
  | "cache_hit"
  | "generated"
  | "regenerated"
  | "fallback_composite"
  | "text_only"

export type ScenePipelineOutcome = {
  phase: ScenePipelinePhase
  imageUrl?: string
  cacheKey: string
  check?: SceneVisionCheckResult
}

export type SceneImageGenerator = (input: {
  prompt: string
  negative: string
  seed: number
  correctiveClause?: string
}) => Promise<{ imageRef: string }>

export async function runSceneImagePipeline(input: {
  spec: SceneSpec
  refSheets: Record<string, ReferenceSheet>
  cache: SceneImageCache
  vision: SceneVisionAdapter
  generate: SceneImageGenerator
  fallbackComposite: (spec: SceneSpec) => string
  imageModel?: string
}): Promise<ScenePipelineOutcome> {
  const pkg = buildScenePrompt(input.spec, input.refSheets)
  const key = sceneCacheKey({
    spec: input.spec,
    tier: input.spec.tier,
    seed: pkg.seed,
    model: input.imageModel,
  })
  const cached = await input.cache.get(key)
  if (cached) {
    return { phase: "cache_hit", imageUrl: cached, cacheKey: key }
  }

  const locked: Record<string, string[]> = {}
  for (const c of input.spec.characters) {
    locked[c.id] = input.refSheets[c.refSheetId]?.lockedTokens ?? []
  }

  const attempt = async (corrective?: string) => {
    const gen = await input.generate({
      prompt: pkg.prompt,
      negative: pkg.negative,
      seed: pkg.seed,
      correctiveClause: corrective,
    })
    return input.vision.checkScene({
      imageRef: gen.imageRef,
      spec: input.spec,
      lockedTokensByCharacter: locked,
    })
  }

  try {
    const first = await attempt()
    if (sceneVisionCheckPasses(input.spec, first)) {
      const url = `generated:${key}`
      await input.cache.set(key, url)
      return { phase: "generated", imageUrl: url, cacheKey: key, check: first }
    }
    const corrective = buildVisionCorrectiveClause(input.spec, first)
    const second = await attempt(corrective)
    if (sceneVisionCheckPasses(input.spec, second)) {
      const url = `generated:${key}:retry`
      await input.cache.set(key, url)
      return { phase: "regenerated", imageUrl: url, cacheKey: key, check: second }
    }
  } catch {
    // fall through to composite
  }

  const composite = input.fallbackComposite(input.spec)
  return { phase: "fallback_composite", imageUrl: composite, cacheKey: key }
}