/**
 * AI Provider Configuration
 * - XAI_API_KEY: used for DM chat, images, and TTS (grok-3, grok-4, grok-vision, grok-audio-tts)
 * - integration_XAI_API_KEY: legacy; kept for compatibility
 */

import { createXai } from "@ai-sdk/xai"

// xAI provider instance — lazy; createXai does not throw at import if key is absent
const xai = createXai({ apiKey: process.env.XAI_API_KEY })

// Check if xAI keys are configured
export const hasXAIServices = () => !!process.env.XAI_API_KEY
export const hasXAIChatKey = () => !!process.env.integration_XAI_API_KEY
export const hasXAI = () => hasXAIServices() || hasXAIChatKey()

// Services API key: use XAI_API_KEY for images/TTS
export const getXAIServicesKey = () => process.env.XAI_API_KEY
export const getXAIChatKey = () => process.env.integration_XAI_API_KEY

// Standard DM model — grok-3 via xAI direct.
export const getModel = (_preferXAI = false) => xai("grok-3")

// Mature/NSFW DM model — grok-4 via xAI direct.
export const getMatureModel = () => xai("grok-4")

/**
 * Tier-aware model routing (cost control):
 * - free            → grok-3-mini
 * - basic/medium    → grok-3 (mature mode included, still grok-3)
 * - advanced/max    → grok-3 standard, grok-4 in mature mode
 * Returns the model id alongside the instance so audit rows record reality.
 */
export function getModelForTier(
  tier: "free" | "basic" | "medium" | "advanced" | "max",
  mature: boolean,
): { model: ReturnType<typeof xai>; modelName: string } {
  if (mature && (tier === "advanced" || tier === "max")) {
    return { model: xai("grok-4"), modelName: "grok-4" }
  }
  if (tier === "free") {
    return { model: xai("grok-3-mini"), modelName: "grok-3-mini" }
  }
  return { model: xai("grok-3"), modelName: "grok-3" }
}

// Cheap utility model for summaries / scene-prompt synthesis.
export const getUtilityModel = () => xai("grok-3-mini")

// Model IDs for reference
export const MODELS = {
  // xAI models
  XAI_GROK_4: "grok-4",
  XAI_GROK_4_VISION: "grok-4-vision", // For image understanding
  
  // Vercel AI Gateway models (fallback)
  GATEWAY_GPT4_MINI: "openai/gpt-4.1-mini",
  GATEWAY_GPT4: "openai/gpt-4.1",
  GATEWAY_CLAUDE: "anthropic/claude-sonnet-4",
} as const

// xAI API endpoints (per docs.x.ai)
export const XAI_ENDPOINTS = {
  CHAT: "https://api.x.ai/v1/chat/completions",
  IMAGES: "https://api.x.ai/v1/images/generations",
  TTS: "https://api.x.ai/v1/tts", // NOT /audio/speech
} as const

// xAI model names (per docs.x.ai)
export const XAI_MODELS = {
  IMAGE: "grok-imagine-image-quality", // NOT grok-vision
  // TTS doesn't use a model parameter, uses voice_id instead
} as const

// xAI TTS voices
export const XAI_TTS_VOICES = {
  EVE: "eve",    // Energetic, upbeat (default)
  ARA: "ara",    // Warm, friendly
  REX: "rex",    // Confident, clear (professional)
  SAL: "sal",    // Smooth, balanced
  LEO: "leo",    // Authoritative, strong
} as const

// note: unused
// Helper to make direct xAI API calls with fallback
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
