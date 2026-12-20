import type { NarrationRoute } from "@/lib/ai/provider"

/**
 * OpenRouter DeepSeek V4 models reason by default (default effort "high"), and
 * hidden reasoning tokens count against maxOutputTokens. With the DM's 320-360
 * token cap the model can spend the whole budget thinking and return no
 * narration, which surfaces as DM_EMPTY_COMPLETION. Turn reasoning off for
 * those models so the budget goes to visible narration.
 */
export function openRouterReasoningOptions(
  modelName: string,
): { openai: { reasoningEffort: "none" } } | undefined {
  if (!/^deepseek\//i.test(modelName.trim())) return undefined
  if (!/deepseek-v\d/i.test(modelName)) return undefined
  return { openai: { reasoningEffort: "none" } }
}

/** Provider options for a DM narration call, per route. */
export function narrationProviderOptions(
  route: Pick<NarrationRoute, "provider" | "modelName">,
  xaiOptions: { xai: { reasoningEffort: "low" } } | undefined,
): { xai: { reasoningEffort: "low" } } | { openai: { reasoningEffort: "none" } } | undefined {
  if (route.provider === "xai") return xaiOptions
  if (route.provider === "openrouter") return openRouterReasoningOptions(route.modelName)
  return undefined
}
