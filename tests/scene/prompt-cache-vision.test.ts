import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { presetAppearance } from "@/lib/game/appearance"
import { buildSceneSpec } from "@/lib/scene/build-scene-spec"
import { buildScenePrompt } from "@/lib/scene/prompt-builder"
import {
  canonicalJson,
  sceneCacheKey,
  InMemorySceneImageCache,
} from "@/lib/scene/cache"
import {
  DEFAULT_SCENE_VISION_MODEL,
  sceneVisionCheckPasses,
  type SceneVisionAdapter,
  type SceneVisionCheckResult,
} from "@/lib/scene/vision-check"
import { loadBuiltinReferenceSheets } from "@/lib/scene/reference-sheets"
import { runSceneImagePipeline } from "@/lib/scene/pipeline"
import { SCENE_STYLE_VERSION } from "@/lib/scene/types"

const matureEligible = {
  isGuest: false,
  isAdult: true,
  accountMatureOptIn: true,
  hasRecordedMatureAttestation: true,
  sessionContentMode: "mature" as const,
}

function sampleSpec() {
  const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
  memory.scene.present = ["ysra_venn"]
  return buildSceneSpec({
    memory,
    playerSavedLocation: "Lantern Quay",
    appearance: presetAppearance("scholar"),
    mature: matureEligible,
    turnCount: 3,
  })
}

describe("scene prompt builder", () => {
  it("is deterministic for the same spec", () => {
    const spec = sampleSpec()
    const sheets = loadBuiltinReferenceSheets()
    const a = buildScenePrompt(spec, sheets)
    const b = buildScenePrompt(spec, sheets)
    expect(a.prompt).toBe(b.prompt)
    expect(a.negative).toBe(b.negative)
    expect(a).toMatchObject({ seed: a.seed })
    expect(a.prompt).toMatch(/painterly cartoon/i)
    expect(a.prompt).toMatch(/steamy tier/i)
    expect(a.negative).toMatch(/no nudity/i)
  })
})

describe("scene cache key", () => {
  it("is stable and tier-separated", () => {
    const spec = sampleSpec()
    const k1 = sceneCacheKey({ spec, tier: "steamy", seed: 42 })
    const k2 = sceneCacheKey({ spec, tier: "pg13", seed: 42 })
    expect(k1).not.toBe(k2)
    expect(k1).toBe(sceneCacheKey({ spec, tier: "steamy", seed: 42 }))
    const withoutTurn = { ...spec, turn: spec.turn + 5 }
    expect(sceneCacheKey({ spec: withoutTurn, tier: "steamy", seed: 42 })).toBe(k1)
  })

  it("canonicalJson sorts keys", () => {
    expect(canonicalJson({ b: 1, a: 2 })).toBe('{"a":2,"b":1}')
  })

  it("bumps key when style version changes", () => {
    const spec = sampleSpec()
    const base = sceneCacheKey({ spec, tier: "steamy", styleVersion: SCENE_STYLE_VERSION })
    const next = sceneCacheKey({ spec, tier: "steamy", styleVersion: "v2" })
    expect(base).not.toBe(next)
  })
})

describe("scene vision check + pipeline", () => {
  it("uses configured model id", () => {
    expect(DEFAULT_SCENE_VISION_MODEL).toBe("qwen/qwen3.7-flash")
  })

  it("passes only when sync + moderation fields match", () => {
    const spec = sampleSpec()
    const pass: SceneVisionCheckResult = {
      characters_present: spec.characters.map((c) => c.id),
      character_count: spec.characters.length,
      location_match: true,
      time_of_day_match: true,
      outfit_match: Object.fromEntries(spec.characters.map((c) => [c.id, true])),
      identity_match: Object.fromEntries(spec.characters.map((c) => [c.id, true])),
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
      confidence: 0.9,
      reason: "ok",
    }
    expect(sceneVisionCheckPasses(spec, pass)).toBe(true)
    expect(sceneVisionCheckPasses(spec, { ...pass, moderation: { ...pass.moderation, nudity: true } })).toBe(
      false,
    )
  })

  it("retries once then falls back to composite (mock adapter, $0)", async () => {
    const spec = sampleSpec()
    const sheets = loadBuiltinReferenceSheets()
    const cache = new InMemorySceneImageCache()
    let calls = 0
    const vision: SceneVisionAdapter = {
      modelId: DEFAULT_SCENE_VISION_MODEL,
      async checkScene() {
        calls += 1
        return {
          characters_present: [],
          character_count: 0,
          location_match: false,
          time_of_day_match: false,
          outfit_match: {},
          identity_match: {},
          tier_compliance: false,
          moderation: {
            nudity: true,
            sex_act_or_intimate_touching: false,
            youthful_or_not_clearly_adult: false,
            real_person_likeness: false,
            non_consensual: false,
            sexualized_gore: false,
            style_ok: false,
          },
          confidence: 0.2,
          reason: "fail",
        }
      },
    }

    const outcome = await runSceneImagePipeline({
      spec,
      refSheets: sheets,
      cache,
      vision,
      generate: async () => ({ imageRef: "mock-image" }),
      fallbackComposite: (s) => `plate+portraits:${s.locationSlug}`,
    })

    expect(calls).toBe(2)
    expect(outcome.phase).toBe("fallback_composite")
    expect(outcome.imageUrl).toMatch(/plate\+portraits/)
  })
})