import { createHash } from "node:crypto"

export interface NarrationCachePlan {
  stablePrefix: string
  volatileTail: string
  cacheKey: string
  cacheable: boolean
}

/** Keep the static narrator prefix byte-stable so providers can cache it. */
export function planNarrationPromptCache(stablePrefix: string, volatileTail: string): NarrationCachePlan {
  const prefix = stablePrefix.trimEnd()
  return {
    stablePrefix: prefix,
    volatileTail: volatileTail.trim(),
    cacheKey: createHash("sha256").update(prefix).digest("hex"),
    cacheable: prefix.length >= 400,
  }
}

export function joinCachedPrompt(plan: NarrationCachePlan): string {
  return `${plan.stablePrefix}\n\n${plan.volatileTail}`
}
