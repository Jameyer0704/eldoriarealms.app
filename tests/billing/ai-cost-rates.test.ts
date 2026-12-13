import { describe, expect, it } from "vitest"
import {
  USD_MICROCENTS,
  estimateAiCallCostMicrocents,
  microcentsToCents,
} from "@/lib/billing/ai-cost-rates"
import { utcMonthRange } from "@/lib/billing/ai-cost-query"
import { getUserMonthlyAiCostCents } from "@/lib/billing/ai-cost-query"
import {
  IMAGE_USD_EACH,
  VENICE_INPUT_USD_PER_MILLION,
  VENICE_OUTPUT_USD_PER_MILLION,
  XAI_INPUT_USD_PER_MILLION,
  XAI_OUTPUT_USD_PER_MILLION,
} from "@/lib/billing/cost"

describe("estimateAiCallCostMicrocents", () => {
  it("matches grok-4.20 token rates", () => {
    expect(
      estimateAiCallCostMicrocents({
        model: "grok-4.20-0309-non-reasoning",
        callType: "dm_turn",
        inputTokens: 8000,
        outputTokens: 200,
      }),
    ).toBe(1_050_000)
  })

  it("charges per image unit for Gemini", () => {
    expect(
      estimateAiCallCostMicrocents({
        model: "google/gemini-2.5-flash-image",
        callType: "scene_art",
        units: 1,
      }),
    ).toBe(3_000_000)
  })

  it("returns zero for tts", () => {
    expect(
      estimateAiCallCostMicrocents({
        model: "google/gemini-2.5-flash-image",
        callType: "tts",
        units: 1,
        inputTokens: 5000,
      }),
    ).toBe(0)
  })

  it("treats non-finite tokens as zero", () => {
    expect(
      estimateAiCallCostMicrocents({
        model: "grok-4.20-0309-non-reasoning",
        callType: "dm_turn",
        inputTokens: Number.NaN,
        outputTokens: Number.POSITIVE_INFINITY,
      }),
    ).toBe(0)
  })

  it("matches mistral nemo input", () => {
    expect(
      estimateAiCallCostMicrocents({
        model: "mistralai/mistral-nemo",
        callType: "dm_turn",
        inputTokens: 1_000_000,
        outputTokens: 0,
      }),
    ).toBe(2_900_000)
  })

  it("locks rates to planning constants", () => {
    expect(Math.round(XAI_INPUT_USD_PER_MILLION * USD_MICROCENTS)).toBeGreaterThan(0)
    expect(Math.round(XAI_OUTPUT_USD_PER_MILLION * USD_MICROCENTS)).toBeGreaterThan(0)
    expect(Math.round(VENICE_INPUT_USD_PER_MILLION * USD_MICROCENTS)).toBe(20_000_000)
    expect(Math.round(VENICE_OUTPUT_USD_PER_MILLION * USD_MICROCENTS)).toBe(90_000_000)
    expect(Math.round(IMAGE_USD_EACH * USD_MICROCENTS)).toBe(3_000_000)
  })
})

describe("microcentsToCents", () => {
  it("rounds microcents to cents", () => {
    expect(microcentsToCents(1_050_000)).toBe(1)
    expect(microcentsToCents(500_000)).toBe(1)
  })
})

describe("utcMonthRange", () => {
  it("bounds December 2026 in UTC", () => {
    const { start, end } = utcMonthRange("2026-12")
    expect(start.toISOString()).toBe("2026-12-01T00:00:00.000Z")
    expect(end.toISOString()).toBe("2027-01-01T00:00:00.000Z")
  })
})

describe("getUserMonthlyAiCostCents", () => {
  it("rejects invalid year-month", async () => {
    await expect(getUserMonthlyAiCostCents("user", "2026-13")).rejects.toThrow()
  })
})