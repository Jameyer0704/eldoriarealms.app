/**
 * AI Provider Configuration
 * Primary: xAI (Grok) - used for chat, images, and TTS
 * Fallback: Vercel AI Gateway - if xAI fails or is unavailable
 */

import { xai } from "@ai-sdk/xai"

// Check if xAI is configured
export const hasXAI = () => !!process.env.XAI_API_KEY

// Primary model: xAI Grok-4
export const getXAIModel = (modelId = "grok-4") => {
  if (!process.env.XAI_API_KEY) {
    throw new Error("XAI_API_KEY is not configured")
  }
  return xai(modelId)
}

// Fallback: Vercel AI Gateway (use model string directly with AI SDK)
export const getGatewayModelId = (modelId = "openai/gpt-4.1-mini") => modelId

// Get the best available model (xAI preferred, gateway fallback)
export const getModel = (preferXAI = true) => {
  if (preferXAI && hasXAI()) {
    return getXAIModel("grok-4")
  }
  // Return gateway model ID string for use with AI SDK
  return "openai/gpt-4.1-mini" as const
}

// Model IDs for reference
export const MODELS = {
  // xAI models
  XAI_GROK_4: "grok-4",
  XAI_GROK_4_VISION: "grok-4-vision", // For image understanding
  
  // Vercel AI Gateway models (fallback)
  GATEWAY_GPT4_MINI: "openai/gpt-4.1-mini",
  GATEWAY_GPT4: "openai/gpt-4.1",
  GATEWAY_CLAUDE: "anthropic/claude-opus-4.6",
} as const

// xAI API endpoints
export const XAI_ENDPOINTS = {
  CHAT: "https://api.x.ai/v1/chat/completions",
  IMAGES: "https://api.x.ai/v1/images/generations",
  TTS: "https://api.x.ai/v1/audio/speech",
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
