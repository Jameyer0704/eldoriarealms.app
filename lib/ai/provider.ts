/**
 * AI Provider Configuration
 * - XAI_API_KEY: used for images and TTS (grok-vision, grok-audio-tts)
 * - integration_XAI_API_KEY: used for direct API calls to xAI TTS/images if needed
 * - Fallback: Vercel AI Gateway (OpenAI) for all services
 */

import { createXai } from "@ai-sdk/xai"

// Check if xAI keys are configured
export const hasXAIServices = () => !!process.env.XAI_API_KEY
export const hasXAIChatKey = () => !!process.env.integration_XAI_API_KEY
export const hasXAI = () => hasXAIServices() || hasXAIChatKey()

// Services API key: use XAI_API_KEY for images/TTS
export const getXAIServicesKey = () => process.env.XAI_API_KEY
export const getXAIChatKey = () => process.env.integration_XAI_API_KEY

// Primary chat provider: xAI direct, funded via integration_XAI_API_KEY. This
// avoids the Vercel AI Gateway's limited free credits, which exhaust under
// sustained play and surface as a 500 "credit balance too low" error.
const xaiChat = createXai({
  apiKey: process.env.integration_XAI_API_KEY ?? process.env.XAI_API_KEY,
})

// Fallback: Vercel AI Gateway (bare model strings resolved by the AI SDK).
export const getGatewayModelId = (modelId = "openai/gpt-4.1-mini") => modelId

// Standard DM model — xAI Grok 3 (fast, capable, funded).
export const getModel = (_preferXAI = false) => xaiChat("grok-3")

// Mature/NSFW DM model — xAI Grok 4 (handles adult content; funded).
export const getMatureModel = () => xaiChat("grok-4")

// Gateway fallbacks — used only if the direct xAI call fails.
export const getGatewayModel = () => "openai/gpt-4.1-mini" as const
export const getGatewayMatureModel = () => "xai/grok-4.1-fast-reasoning" as const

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
