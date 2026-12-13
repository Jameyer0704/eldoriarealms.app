import { USD_MICROCENTS } from "@/lib/billing/cost"

export const DEFAULT_GLOBAL_DAILY_CAP_USD = 25
export const DEFAULT_FREE_DAILY_CAP_USD = 5

export const SPEND_BREAKER_FREE_MESSAGE =
  "High demand right now — try again shortly or upgrade for priority access."
export const SPEND_BREAKER_GLOBAL_MESSAGE =
  "Eldoria's storytellers are at capacity. Try again shortly."

export type SpendBreakerCode = "AI_SPEND_BREAKER_FREE" | "AI_SPEND_BREAKER_GLOBAL"

export interface SpendBreakerDecision {
  allowed: boolean
  scope: "open" | "free_pool" | "global"
  code: SpendBreakerCode | null
  playerMessage: string | null
}

export function parseUsdCap(raw: string | undefined, fallback: number): number {
  if (raw == null) return fallback
  const trimmed = raw.trim()
  if (!trimmed) return fallback
  const n = Number(trimmed)
  if (!Number.isFinite(n) || n < 0) return fallback
  return n
}

export function usdToMicrocents(usd: number): number {
  if (!Number.isFinite(usd) || usd < 0) return 0
  return Math.round(usd * USD_MICROCENTS)
}

export function decideSpendBreaker(input: {
  globalMicrocents: number
  freeMicrocents: number
  globalCapMicrocents: number
  freeCapMicrocents: number
  exemptFromFreePool: boolean
  inFlightFollowUp: boolean
}): SpendBreakerDecision {
  if (input.inFlightFollowUp) {
    return { allowed: true, scope: "open", code: null, playerMessage: null }
  }

  const globalMicrocents = Number.isFinite(input.globalMicrocents) ? input.globalMicrocents : 0
  const freeMicrocents = Number.isFinite(input.freeMicrocents) ? input.freeMicrocents : 0
  const globalCap =
    Number.isFinite(input.globalCapMicrocents) && input.globalCapMicrocents >= 0
      ? input.globalCapMicrocents
      : 0
  const freeCap =
    Number.isFinite(input.freeCapMicrocents) && input.freeCapMicrocents >= 0
      ? input.freeCapMicrocents
      : 0

  if (globalMicrocents >= globalCap) {
    return {
      allowed: false,
      scope: "global",
      code: "AI_SPEND_BREAKER_GLOBAL",
      playerMessage: SPEND_BREAKER_GLOBAL_MESSAGE,
    }
  }

  if (!input.exemptFromFreePool && freeMicrocents >= freeCap) {
    return {
      allowed: false,
      scope: "free_pool",
      code: "AI_SPEND_BREAKER_FREE",
      playerMessage: SPEND_BREAKER_FREE_MESSAGE,
    }
  }

  return { allowed: true, scope: "open", code: null, playerMessage: null }
}