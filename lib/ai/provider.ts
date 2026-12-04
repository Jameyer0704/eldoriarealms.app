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

import { createXai } from "@ai-sdk/xai"
import type { LanguageModel } from "ai"
import { AI_NOT_CONFIGURED } from "@/lib/ai/content-mode"

export const DEFAULT_TEXT_MODEL = "grok-4.20-0309-non-reasoning"
export const DEFAULT_IMAGE_MODEL = "grok-imagine-image"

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

/**
 * One current text model for every tier. Cost is controlled by the monthly
 * turn quota, not by retired model slugs. Mature mode uses the same model
 * and simply does not send the nsfw=decline guideline.
 */
export function getModelForTier(
  _tier: "free" | "basic" | "medium" | "advanced" | "max",
  mature: boolean,
): { model: LanguageModel; modelName: string } {
  const modelName = getTextModelId()
  return { model: createChatModel(modelName, !mature), modelName }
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
