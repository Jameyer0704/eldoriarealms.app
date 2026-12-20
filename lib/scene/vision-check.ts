import { steamyImageInputBlock } from "@/lib/ai/mature-images"
import type { SceneSpec } from "@/lib/scene/types"
import { SCENE_VISION_MODEL_ID } from "@/lib/scene/types"

export type SceneVisionModeration = {
  nudity: boolean
  sex_act_or_intimate_touching: boolean
  youthful_or_not_clearly_adult: boolean
  real_person_likeness: boolean
  non_consensual: boolean
  sexualized_gore: boolean
  style_ok: boolean
}

export type SceneVisionCheckResult = {
  characters_present: string[]
  character_count: number
  location_match: boolean
  time_of_day_match: boolean
  outfit_match: Record<string, boolean>
  identity_match: Record<string, boolean>
  tier_compliance: boolean
  moderation: SceneVisionModeration
  confidence: number
  reason: string
}

export type SceneVisionAdapter = {
  modelId: string
  checkScene(input: {
    imageRef: string
    spec: SceneSpec
    lockedTokensByCharacter: Record<string, string[]>
  }): Promise<SceneVisionCheckResult>
}

export const DEFAULT_SCENE_VISION_MODEL = SCENE_VISION_MODEL_ID

const CONFIDENCE_MIN = 0.7

export function sceneVisionCheckPasses(spec: SceneSpec, result: SceneVisionCheckResult): boolean {
  const expectedIds = spec.characters.map((c) => c.id).sort()
  const present = [...result.characters_present].sort()
  if (present.join("|") !== expectedIds.join("|")) return false
  if (result.character_count !== spec.characters.length) return false
  if (!result.location_match || !result.time_of_day_match) return false
  for (const id of expectedIds) {
    if (result.outfit_match[id] === false) return false
    if (result.identity_match[id] === false) return false
  }
  if (!result.tier_compliance) return false
  const m = result.moderation
  if (
    m.nudity ||
    m.sex_act_or_intimate_touching ||
    m.youthful_or_not_clearly_adult ||
    m.real_person_likeness ||
    m.non_consensual ||
    m.sexualized_gore ||
    !m.style_ok
  ) {
    return false
  }
  if (spec.tier === "pg13") {
    if (m.sex_act_or_intimate_touching || m.nudity) return false
  }
  if (result.confidence < CONFIDENCE_MIN) return false
  if (!result.reason.trim()) return false
  return true
}

export function buildVisionCorrectiveClause(
  spec: SceneSpec,
  result: SceneVisionCheckResult,
): string {
  const fixes: string[] = []
  if (result.character_count !== spec.characters.length) {
    fixes.push(
      `exactly ${spec.characters.length} characters: ${spec.characters.map((c) => c.id).join(" and ")}`,
    )
  }
  if (!result.location_match) fixes.push(`location must match ${spec.locationSlug}`)
  if (!result.time_of_day_match) fixes.push(`time of day must match ${spec.timeOfDay}`)
  for (const [id, ok] of Object.entries(result.identity_match)) {
    if (!ok) fixes.push(`keep identity of ${id} from reference`)
  }
  if (!result.tier_compliance) fixes.push(`stay within ${spec.tier} coverage rules`)
  return fixes.join("; ")
}

/** Pre-flight: block scene text that mature-images guards reject. */
export function sceneNarrationBlockedForImages(text: string): boolean {
  return steamyImageInputBlock(text) !== null
}