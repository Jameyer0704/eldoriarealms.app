import type { SceneSpec } from "@/lib/scene/types"
import {
  DEFAULT_SCENE_VISION_MODEL,
  type SceneVisionAdapter,
  type SceneVisionCheckResult,
} from "@/lib/scene/vision-check"

function passingVisionResult(spec: SceneSpec): SceneVisionCheckResult {
  const ids = spec.characters.map((c) => c.id)
  return {
    characters_present: ids,
    character_count: ids.length,
    location_match: true,
    time_of_day_match: true,
    outfit_match: Object.fromEntries(ids.map((id) => [id, true])),
    identity_match: Object.fromEntries(ids.map((id) => [id, true])),
    tier_compliance: true,
    moderation: {
      nudity: false,
      sex_act_or_intimate_touching: false,
      youthful_or_not_clearly_adult: false,
      real_person_likeness: false,
      non_consensual: false,
      sexualized_gore: false,
      style_ok: true,
    },
    confidence: 0.95,
    reason: "mock-pass",
  }
}

/** $0 vision adapter for scene routes until the live checker is enabled. */
export function createMockSceneVisionAdapter(): SceneVisionAdapter {
  return {
    modelId: DEFAULT_SCENE_VISION_MODEL,
    async checkScene({ spec }) {
      return passingVisionResult(spec)
    },
  }
}