import { afterEach, describe, expect, it } from "vitest"
import { resetXaiFailoverForTests } from "@/lib/ai/xai-failover"
import {
  DEFAULT_MATURE_FALLBACK_MODEL,
  DEFAULT_MATURE_MODEL,
  applyContentGuidelines,
  resolveMatureFallbackRoute,
  resolveNarrationRoute,
} from "@/lib/ai/provider"

const ENV_KEYS = ["XAI_API_KEY", "OPENROUTER_API_KEY", "MATURE_MODEL", "MATURE_FALLBACK_MODEL", "XAI_MODEL"] as const

describe("narration routing", () => {
  const previous: Record<string, string | undefined> = {}

  afterEach(() => {
    resetXaiFailoverForTests()
    delete process.env.FORCE_OPENROUTER
    for (const key of ENV_KEYS) {
      if (previous[key] === undefined) delete process.env[key]
      else process.env[key] = previous[key]
    }
  })

  function setEnv(values: Partial<Record<(typeof ENV_KEYS)[number], string>>) {
    for (const key of ENV_KEYS) previous[key] = process.env[key]
    for (const key of ENV_KEYS) delete process.env[key]
    Object.assign(process.env, values)
  }

  it("sends PG-13 turns to xAI with the nsfw decline guideline", () => {
    setEnv({ XAI_API_KEY: "xai-test", OPENROUTER_API_KEY: "sk-or-test" })
    const route = resolveNarrationRoute(false)
    expect(route.provider).toBe("xai")
    expect(route.declineNsfw).toBe(true)
    expect(route.modelName).toBe("grok-4.20-0309-non-reasoning")
  })

  it("sends mature turns to OpenRouter and does not decline nsfw", () => {
    setEnv({
      XAI_API_KEY: "xai-test",
      OPENROUTER_API_KEY: "sk-or-test",
      MATURE_MODEL: "cognitivecomputations/dolphin-mistral-24b-venice-edition",
    })
    const route = resolveNarrationRoute(true)
    expect(route.provider).toBe("openrouter")
    expect(route.declineNsfw).toBe(false)
    expect(route.modelName).toBe(DEFAULT_MATURE_MODEL)
  })

  it("falls back to xAI without the decline guideline when OpenRouter is not configured", () => {
    setEnv({ XAI_API_KEY: "xai-test" })
    const route = resolveNarrationRoute(true)
    expect(route.provider).toBe("xai")
    expect(route.declineNsfw).toBe(false)
    const body = applyContentGuidelines(JSON.stringify({ model: route.modelName, messages: [] }), route.declineNsfw)
    expect(JSON.parse(body).guidelines).toBeUndefined()
  })

  it("uses the cheap Mistral Nemo fallback id after the primary mature model", () => {
    setEnv({ OPENROUTER_API_KEY: "sk-or-test" })
    const route = resolveMatureFallbackRoute()
    expect(route.provider).toBe("openrouter")
    expect(route.declineNsfw).toBe(false)
    expect(route.modelName).toBe(DEFAULT_MATURE_FALLBACK_MODEL)
    expect(route.modelName).toBe("mistralai/mistral-nemo")
  })
})
