import { afterEach, describe, expect, it } from "vitest"
import {
  DEFAULT_PG13_FALLBACK_MODEL,
  DEFAULT_SUMMARY_FALLBACK_MODEL,
  applyContentGuidelines,
  resolveNarrationRoute,
  resolveUtilityRoute,
} from "@/lib/ai/provider"
import {
  XAI_FAILOVER_TTL_MS,
  forceOpenRouter,
  isXaiCreditFailure,
  isXaiDown,
  markXaiDown,
  resetXaiFailoverForTests,
  shouldSkipXai,
} from "@/lib/ai/xai-failover"
import { extractOpenRouterImageUrl } from "@/lib/ai/openrouter-image"

const ENV = ["XAI_API_KEY", "OPENROUTER_API_KEY", "FORCE_OPENROUTER", "OPENROUTER_PG13_MODEL"] as const

describe("xAI credit detection", () => {
  afterEach(() => {
    resetXaiFailoverForTests()
    for (const key of ENV) delete process.env[key]
  })

  it("treats 402 and quota or balance errors as exhausted credits", () => {
    expect(isXaiCreditFailure({ status: 402, message: "Payment Required" })).toBe(true)
    expect(isXaiCreditFailure({ status: 429, message: "insufficient_quota: credit balance is too low" })).toBe(true)
    expect(isXaiCreditFailure({ statusCode: 429, message: "You exceeded your current quota" })).toBe(true)
    expect(isXaiCreditFailure({ message: "Insufficient balance for this request" })).toBe(true)
  })

  it("does not treat a plain rate limit as an empty account", () => {
    expect(isXaiCreditFailure({ status: 429, message: "Too many requests" })).toBe(false)
    expect(isXaiCreditFailure({ status: 500, message: "internal error" })).toBe(false)
  })

  it("skips xAI when forced, when the key is missing, and for an hour after a credit failure", () => {
    process.env.FORCE_OPENROUTER = "1"
    expect(forceOpenRouter()).toBe(true)
    expect(shouldSkipXai(true)).toBe(true)
    delete process.env.FORCE_OPENROUTER

    expect(shouldSkipXai(false)).toBe(true)
    expect(shouldSkipXai(true)).toBe(false)

    const now = 1_000_000
    markXaiDown(now + XAI_FAILOVER_TTL_MS)
    expect(isXaiDown(now + 1000)).toBe(true)
    expect(isXaiDown(now + XAI_FAILOVER_TTL_MS + 1)).toBe(false)
  })
})

describe("failover routing", () => {
  afterEach(() => {
    resetXaiFailoverForTests()
    for (const key of ENV) delete process.env[key]
  })

  it("keeps PG-13 on xAI with the decline guideline while credits are fine", () => {
    process.env.XAI_API_KEY = "xai-test"
    process.env.OPENROUTER_API_KEY = "sk-or-test"
    const route = resolveNarrationRoute(false)
    expect(route.provider).toBe("xai")
    expect(route.declineNsfw).toBe(true)
  })

  it("moves PG-13 narration to the cheap OpenRouter model when xAI is down, without the decline guideline", () => {
    process.env.XAI_API_KEY = "xai-test"
    process.env.OPENROUTER_API_KEY = "sk-or-test"
    process.env.FORCE_OPENROUTER = "1"
    const route = resolveNarrationRoute(false)
    expect(route.provider).toBe("openrouter")
    expect(route.modelName).toBe(DEFAULT_PG13_FALLBACK_MODEL)
    expect(route.declineNsfw).toBe(false)
    const body = applyContentGuidelines(JSON.stringify({ model: route.modelName }), route.declineNsfw)
    expect(JSON.parse(body).guidelines).toBeUndefined()
  })

  it("leaves mature narration on its OpenRouter model", () => {
    process.env.XAI_API_KEY = "xai-test"
    process.env.OPENROUTER_API_KEY = "sk-or-test"
    process.env.FORCE_OPENROUTER = "1"
    const route = resolveNarrationRoute(true)
    expect(route.provider).toBe("openrouter")
    expect(route.modelName).toBe("cognitivecomputations/dolphin-mistral-24b-venice-edition")
  })

  it("uses the cheapest summary model on OpenRouter when xAI is skipped", () => {
    process.env.OPENROUTER_API_KEY = "sk-or-test"
    const route = resolveUtilityRoute()
    expect(route.provider).toBe("openrouter")
    expect(route.modelName).toBe(DEFAULT_SUMMARY_FALLBACK_MODEL)
  })
})

describe("extractOpenRouterImageUrl", () => {
  it("reads an image url from an OpenRouter chat image response", () => {
    expect(
      extractOpenRouterImageUrl({
        choices: [{ message: { images: [{ image_url: { url: "https://cdn.example/scene.png" } }] } }],
      }),
    ).toBe("https://cdn.example/scene.png")
  })

  it("returns null when the backup model did not draw anything", () => {
    expect(extractOpenRouterImageUrl({ choices: [{ message: { content: "sorry" } }] })).toBeNull()
  })

  it("accepts inline data URLs from multimodal content parts", () => {
    const data = "data:image/png;base64,AAAA"
    expect(
      extractOpenRouterImageUrl({
        choices: [
          {
            message: {
              content: [{ type: "image_url", image_url: { url: data } }],
            },
          },
        ],
      }),
    ).toBe(data)
  })
})
