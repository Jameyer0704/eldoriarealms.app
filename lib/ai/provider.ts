/**
 * AI provider configuration.
 *
 * Text, images, and speech all go to xAI with XAI_API_KEY.
 * Default text model is a current non-reasoning Grok (grok-3 / grok-3-mini /
 * grok-4 were retired or redirected in 2026 and no longer match the API catalog).
 *
 * Standard-mode requests send xAI's nsfw=decline guideline so the model stays
 * non-sexual even if a prompt is jailbroken. Mature mode omits that guideline:
 * xAI's default policy allows fictional adult sexual content and only offers
 * a stricter "decline" switch, not an allow switch. See README.
 */

import { createOpenAI } from "@ai-sdk/openai"
import { createXai } from "@ai-sdk/xai"
import type { LanguageModel } from "ai"
import { AI_NOT_CONFIGURED } from "@/lib/ai/content-mode"
import { shouldSkipXai } from "@/lib/ai/xai-failover"

export const DEFAULT_TEXT_MODEL = "grok-4.20-0309-non-reasoning"
export const DEFAULT_IMAGE_MODEL = "grok-imagine-image"

/**
 * Live OpenRouter catalog on 2026-12-09 had no `:free` Venice/Dolphin model.
 * Venice Uncensored is the cheapest listed uncensored roleplay model.
 * Mistral Nemo is the cheap paid fallback ($0.029 / $0.030 per 1M tokens).
 */
export const DEFAULT_MATURE_MODEL = "cognitivecomputations/dolphin-mistral-24b-venice-edition"
export const DEFAULT_MATURE_FALLBACK_MODEL = "mistralai/mistral-nemo"
/**
 * OpenRouter catalog 2026-12-09, quality per dollar for fast text:
 * DeepSeek V4 Flash $0.09 / $0.18 per 1M. Summaries: Llama 3.1 8B $0.05 / $0.08.
 * Images: Gemini 2.5 Flash Image, about $0.03 per output image. No drop-in TTS.
 */
export const DEFAULT_PG13_FALLBACK_MODEL = "deepseek/deepseek-v4-flash"
export const DEFAULT_SUMMARY_FALLBACK_MODEL = "meta-llama/llama-3.1-8b-instruct"
export const DEFAULT_IMAGE_FALLBACK_MODEL = "google/gemini-2.5-flash-image"
export const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"

export const hasXAIServices = () => !!process.env.XAI_API_KEY
export const hasXAIChatKey = () => !!process.env.integration_XAI_API_KEY
export const hasXAI = () => hasXAIServices() || hasXAIChatKey()

export const getXAIServicesKey = () => process.env.XAI_API_KEY
export const getXAIChatKey = () => process.env.integration_XAI_API_KEY

export function getTextModelId(): string {
  const configured = process.env.XAI_MODEL?.trim()
  return configured || DEFAULT_TEXT_MODEL
}

export function getUtilityModelId(): string {
  const configured = process.env.XAI_UTILITY_MODEL?.trim()
  return configured || getTextModelId()
}

export function getImageModelId(): string {
  const configured = process.env.XAI_IMAGE_MODEL?.trim()
  return configured || DEFAULT_IMAGE_MODEL
}

export function getMatureModelId(): string {
  const configured = process.env.MATURE_MODEL?.trim()
  return configured || DEFAULT_MATURE_MODEL
}

export function getMatureFallbackModelId(): string {
  const configured = process.env.MATURE_FALLBACK_MODEL?.trim()
  return configured || DEFAULT_MATURE_FALLBACK_MODEL
}

export const hasOpenRouter = () => !!process.env.OPENROUTER_API_KEY?.trim()

/** True when at least one narration provider can run for this content mode. */
export function hasDmNarrationConfigured(mature: boolean): boolean {
  if (mature) return hasOpenRouter() || (hasXAI() && !shouldSkipXai())
  if (hasXAI() && !shouldSkipXai()) return true
  return hasOpenRouter()
}

export function getFastTextModelId(): string {
  const configured = process.env.XAI_FAST_MODEL?.trim()
  if (configured) return configured
  return "grok-3-mini"
}

export function getPg13FallbackModelId(): string {
  return process.env.OPENROUTER_PG13_MODEL?.trim() || DEFAULT_PG13_FALLBACK_MODEL
}

export function getSummaryFallbackModelId(): string {
  return process.env.OPENROUTER_SUMMARY_MODEL?.trim() || DEFAULT_SUMMARY_FALLBACK_MODEL
}

/** Primary OpenRouter image model for scene/portrait art. */
export function getOpenRouterImageModelId(): string {
  return process.env.OPENROUTER_IMAGE_MODEL?.trim() || DEFAULT_IMAGE_FALLBACK_MODEL
}

/** @deprecated Use getOpenRouterImageModelId */
export function getImageFallbackModelId(): string {
  return getOpenRouterImageModelId()
}

export function assertAiConfigured(): void {
  if (!process.env.XAI_API_KEY) {
    throw new Error(AI_NOT_CONFIGURED)
  }
}

/**
 * Inject xAI's stricter NSFW guideline into a chat-completions JSON body.
 * Mature mode passes declineNsfw=false so the body is unchanged and Grok
 * keeps its default (adult fictional content allowed; minors still forbidden
 * by xAI's acceptable use policy).
 */
export function applyContentGuidelines(body: string, declineNsfw: boolean): string {
  if (!declineNsfw) return body
  try {
    const parsed = JSON.parse(body) as { guidelines?: unknown }
    const existing = Array.isArray(parsed.guidelines) ? parsed.guidelines : []
    parsed.guidelines = [
      ...existing.filter((entry) => {
        if (!entry || typeof entry !== "object") return true
        return (entry as { category?: string }).category !== "nsfw"
      }),
      { type: "policy", category: "nsfw", behavior: "decline" },
    ]
    return JSON.stringify(parsed)
  } catch {
    return body
  }
}

function createChatModel(modelId: string, declineNsfw: boolean): LanguageModel {
  assertAiConfigured()
  const xai = createXai({
    apiKey: process.env.XAI_API_KEY,
    fetch: async (input, init) => {
      if (declineNsfw && init?.body && typeof init.body === "string") {
        init = { ...init, body: applyContentGuidelines(init.body, true) }
      }
      return fetch(input, init)
    },
  })
  return xai(modelId)
}

/** Low reasoning for models that think by default, so narration isn't eaten by hidden tokens. */
export function textProviderOptions(modelName: string): { xai: { reasoningEffort: "low" } } | undefined {
  if (modelName.includes("non-reasoning")) return undefined
  return { xai: { reasoningEffort: "low" } }
}

export const getModel = (_preferXAI = false) => createChatModel(getTextModelId(), true)

export const getMatureModel = () => createChatModel(getTextModelId(), false)

export type NarrationProvider = "xai" | "openrouter"

export interface NarrationRoute {
  model: LanguageModel
  modelName: string
  provider: NarrationProvider
  /** xAI only. Mature OpenRouter calls, and the xAI fallback, leave this off. */
  declineNsfw: boolean
}

// Keep these limits on the server, including fallback requests. OpenRouter's
// prompt and completion rates are USD per million tokens.
export function limitWorldRequest(body: unknown): string {
  if (typeof body !== "string" || new TextEncoder().encode(body).length > 65536)
    throw new Error("WORLD_CONTEXT_LIMIT")
  const request = JSON.parse(body)
  const output = request.max_completion_tokens ?? request.max_tokens
  if (!Array.isArray(request.messages) || !Number.isInteger(output) || output < 1 || output > 700)
    throw new Error("WORLD_OUTPUT_LIMIT")
  return JSON.stringify({
    ...request,
    provider: { sort: "price", max_price: { prompt: 0.5, completion: 1, request: 0 } },
  })
}

function openRouterModel(modelId: string, bounded = false): LanguageModel {
  const key = process.env.OPENROUTER_API_KEY?.trim()
  if (!key) throw new Error(AI_NOT_CONFIGURED)
  const openrouter = createOpenAI({
    apiKey: key,
    baseURL: OPENROUTER_BASE_URL,
    ...(bounded ? { fetch: (input: Parameters<typeof fetch>[0], init?: RequestInit) =>
      fetch(input, { ...init, body: limitWorldRequest(init?.body) }) } : {}),
    headers: {
      "HTTP-Referer": process.env.BETTER_AUTH_URL || "http://localhost:3000",
      "X-Title": "Eldoria",
    },
  })
  return openrouter.chat(modelId)
}

function openRouterRoute(modelName: string, bounded = false): NarrationRoute {
  return {
    model: openRouterModel(modelName, bounded),
    modelName,
    provider: "openrouter",
    declineNsfw: false,
  }
}

/**
 * PG-13 turns stay on xAI and send nsfw=decline, unless xAI has no key,
 * FORCE_OPENROUTER is set, or credits were exhausted in the last hour.
 * Mature turns keep their own OpenRouter model.
 */
export function resolveNarrationRoute(mature: boolean, opts?: { preferFast?: boolean; world?: boolean }): NarrationRoute {
  if (opts?.world) {
    return openRouterRoute(mature ? getMatureModelId() : getPg13FallbackModelId(), true)
  }
  if (mature && hasOpenRouter()) {
    return openRouterRoute(getMatureModelId())
  }
  if (shouldSkipXai()) {
    if (!hasOpenRouter()) throw new Error(AI_NOT_CONFIGURED)
    return openRouterRoute(getPg13FallbackModelId())
  }
  const modelName = opts?.preferFast ? getFastTextModelId() : getTextModelId()
  return {
    model: createChatModel(modelName, !mature),
    modelName,
    provider: "xai",
    declineNsfw: !mature,
  }
}

/** Memory update — Llama on OpenRouter when configured, else utility route. */
export function resolveMemoryRoute(world = false): NarrationRoute {
  if (world) return openRouterRoute(getSummaryFallbackModelId(), true)
  if (hasOpenRouter()) {
    return openRouterRoute(DEFAULT_SUMMARY_FALLBACK_MODEL)
  }
  return resolveUtilityRoute()
}

/** Story summaries. Cheap OpenRouter model when xAI is being skipped. */
export function resolveUtilityRoute(world = false): NarrationRoute {
  if (world) return openRouterRoute(getSummaryFallbackModelId(), true)
  if (shouldSkipXai()) {
    if (!hasOpenRouter()) throw new Error(AI_NOT_CONFIGURED)
    return openRouterRoute(getSummaryFallbackModelId())
  }
  const modelName = getUtilityModelId()
  return {
    model: createChatModel(modelName, false),
    modelName,
    provider: "xai",
    declineNsfw: false,
  }
}

/** Second OpenRouter model if the primary mature model fails before any tokens. */
export function resolveMatureFallbackRoute(bounded = false): NarrationRoute {
  const modelName = getMatureFallbackModelId()
  return {
    model: openRouterModel(modelName, bounded),
    modelName,
    provider: "openrouter",
    declineNsfw: false,
  }
}

/** Mature narration on xAI when OpenRouter refuses or returns empty. */
export function resolveMatureXaiRoute(): NarrationRoute {
  const modelName = getTextModelId()
  return {
    model: createChatModel(modelName, false),
    modelName,
    provider: "xai",
    declineNsfw: false,
  }
}

/**
 * One current text model for every tier. Cost is controlled by the monthly
 * turn quota, not by retired model slugs. Images and summaries stay on xAI.
 */
export function getModelForTier(
  _tier: "free" | "basic" | "medium" | "advanced" | "max",
  mature: boolean,
): { model: LanguageModel; modelName: string } {
  const route = resolveNarrationRoute(mature)
  return { model: route.model, modelName: route.modelName }
}

export const getUtilityModel = () => createChatModel(getUtilityModelId(), false)

export const MODELS = {
  XAI_TEXT: DEFAULT_TEXT_MODEL,
  XAI_IMAGE: DEFAULT_IMAGE_MODEL,
} as const

export const XAI_ENDPOINTS = {
  CHAT: "https://api.x.ai/v1/chat/completions",
  IMAGES: "https://api.x.ai/v1/images/generations",
  TTS: "https://api.x.ai/v1/tts",
} as const

export const XAI_MODELS = {
  IMAGE: DEFAULT_IMAGE_MODEL,
} as const

export const XAI_TTS_VOICES = {
  EVE: "eve",
  ARA: "ara",
  REX: "rex",
  SAL: "sal",
  LEO: "leo",
} as const

export async function callXAIWithFallback<T>(
  xaiCall: () => Promise<T>,
  fallbackCall: () => Promise<T>,
): Promise<{ result: T; usedFallback: boolean }> {
  if (hasXAI()) {
    try {
      const result = await xaiCall()
      return { result, usedFallback: false }
    } catch (error) {
      console.warn("[AI] xAI call failed, using fallback:", error)
    }
  }

  const result = await fallbackCall()
  return { result, usedFallback: true }
}
