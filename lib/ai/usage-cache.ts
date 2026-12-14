/** Map AI SDK usage objects to cached prompt token counts for audit logging. */
export function cachedTokensFromUsage(usage: unknown): number {
  if (!usage || typeof usage !== "object") return 0
  const u = usage as {
    cachedInputTokens?: number
    inputTokenDetails?: { cacheReadTokens?: number }
  }
  if (typeof u.cachedInputTokens === "number" && Number.isFinite(u.cachedInputTokens)) {
    return Math.max(0, Math.floor(u.cachedInputTokens))
  }
  const cacheRead = u.inputTokenDetails?.cacheReadTokens
  if (typeof cacheRead === "number" && Number.isFinite(cacheRead)) {
    return Math.max(0, Math.floor(cacheRead))
  }
  return 0
}