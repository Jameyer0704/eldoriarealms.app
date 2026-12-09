import { afterEach, describe, expect, it } from "vitest"
import { hasDmNarrationConfigured } from "@/lib/ai/provider"
import { resetXaiFailoverForTests } from "@/lib/ai/xai-failover"

const ENV = ["XAI_API_KEY", "OPENROUTER_API_KEY", "FORCE_OPENROUTER"] as const

describe("hasDmNarrationConfigured", () => {
  afterEach(() => {
    resetXaiFailoverForTests()
    for (const key of ENV) delete process.env[key]
  })

  it("allows PG-13 when xAI or OpenRouter is available", () => {
    process.env.XAI_API_KEY = "xai-test"
    expect(hasDmNarrationConfigured(false)).toBe(true)
    delete process.env.XAI_API_KEY
    process.env.OPENROUTER_API_KEY = "sk-or-test"
    expect(hasDmNarrationConfigured(false)).toBe(true)
  })

  it("allows mature when OpenRouter is configured", () => {
    process.env.OPENROUTER_API_KEY = "sk-or-test"
    expect(hasDmNarrationConfigured(true)).toBe(true)
  })

  it("falls back to OpenRouter for PG-13 when xAI is forced off", () => {
    process.env.XAI_API_KEY = "xai-test"
    process.env.OPENROUTER_API_KEY = "sk-or-test"
    process.env.FORCE_OPENROUTER = "1"
    expect(hasDmNarrationConfigured(false)).toBe(true)
  })
})