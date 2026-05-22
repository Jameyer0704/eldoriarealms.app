/**
 * AI Provider Configuration
 * - XAI_API_KEY: used for images and TTS (grok-vision, grok-audio-tts)
 * - integration_XAI_API_KEY: used for direct API calls to xAI TTS/images if needed
 * - Fallback: Vercel AI Gateway (OpenAI) for all services
 */

import { xai } from "@ai-sdk/xai"

// Check if xAI keys are configured
export const hasXAIServices = () => !!process.env.XAI_API_KEY
export const hasXAIChatKey = () => !!process.env.integration_XAI_API_KEY
export const hasXAI = () => hasXAIServices() || hasXAIChatKey()

// Services API key: use XAI_API_KEY for images/TTS
export const getXAIServicesKey = () => process.env.XAI_API_KEY
export const getXAIChatKey = () => process.env.integration_XAI_API_KEY

// Fallback: Vercel AI Gateway (use model string directly with AI SDK)
export const getGatewayModelId = (modelId = "openai/gpt-4.1-mini") => modelId

// Get the best available model (Gateway is reliable default)
export const getModel = (preferXAI = false) => {
  // Use gateway by default for stability, since we have two separate xAI keys
  return "openai/gpt-4.1-mini" as const
}

// Get model for mature/NSFW mode - uses Vercel AI Gateway with a more capable model
export const getMatureModel = () => {
  // Use Claude for mature content - it handles creative adult content well
  return "anthropic/claude-sonnet-4-20250514" as const
}

// Model IDs for reference
export const MODELS = {
  // xAI models
  XAI_GROK_4: "grok-4",
  XAI_GROK_4_VISION: "grok-4-vision", // For image understanding
  
  // Vercel AI Gateway models (fallback)
  GATEWAY_GPT4_MINI: "openai/gpt-4.1-mini",
  GATEWAY_GPT4: "openai/grok-4.1",
  GATEWAY_CLAUDE: "anthropic/claude-opus-4.6",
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
