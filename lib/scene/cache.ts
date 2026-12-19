import { createHash } from "node:crypto"
import type { SceneSpec, SceneTier } from "@/lib/scene/types"
import { SCENE_STYLE_VERSION } from "@/lib/scene/types"

export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) {
    return `[${value.map((entry) => canonicalJson(entry)).join(",")}]`
  }
  const obj = value as Record<string, unknown>
  const keys = Object.keys(obj).sort()
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(",")}}`
}

export function sceneSpecForCache(spec: SceneSpec): Omit<SceneSpec, "turn"> {
  const { turn: _turn, ...rest } = spec
  return rest
}

export function sceneCacheKey(input: {
  spec: SceneSpec
  tier: SceneTier
  styleVersion?: string
  model?: string
  seed?: number
}): string {
  const payload = {
    styleVersion: input.styleVersion ?? SCENE_STYLE_VERSION,
    model: input.model ?? "gemini-flash-image",
    seed: input.seed ?? 0,
    spec: sceneSpecForCache(input.spec),
    tier: input.tier,
  }
  const hash = createHash("sha256").update(canonicalJson(payload)).digest("hex")
  return `scene:v1:${input.tier}:${hash}`
}

export interface SceneImageCache {
  get(key: string): Promise<string | null>
  set(key: string, artifactUrl: string): Promise<void>
}

export class InMemorySceneImageCache implements SceneImageCache {
  private readonly store = new Map<string, string>()

  async get(key: string): Promise<string | null> {
    return this.store.get(key) ?? null
  }

  async set(key: string, artifactUrl: string): Promise<void> {
    this.store.set(key, artifactUrl)
  }
}