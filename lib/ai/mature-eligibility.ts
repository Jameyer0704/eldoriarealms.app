import type { RomanceHeatLevel } from "@/lib/ai/mature-heat"
import { resolveEffectiveRomanceHeat } from "@/lib/ai/mature-heat"

export type EffectiveContentMode = "mature" | "standard"

/**
 * Verified 18+ DOB and account opt-in are both required for mature narration.
 * Guests and under-18 accounts are always PG-13 (closed door).
 */
export function isMatureNarrationEligible(input: {
  isGuest: boolean
  isAdult: boolean
  accountOptIn: boolean
}): boolean {
  if (input.isGuest) return false
  if (!input.isAdult) return false
  return input.accountOptIn
}

/**
 * Strict gate for K2+ wiring. Legacy two-field callers keep using `resolveEffectiveContentMode` in content-mode.ts.
 */
export function resolveStrictEffectiveContentMode(input: {
  sessionContentMode: string | null | undefined
  isGuest: boolean
  isAdult: boolean
  accountOptIn: boolean
}): EffectiveContentMode {
  if (!isMatureNarrationEligible(input)) return "standard"
  if (input.sessionContentMode === "mature") return "mature"
  return "standard"
}

export function resolvePlayerRomanceHeat(input: {
  isGuest: boolean
  isAdult: boolean
  accountOptIn: boolean
  sessionContentMode: string | null | undefined
  requestedHeat?: RomanceHeatLevel | string | null | undefined
  fadeToBlack?: boolean
}): RomanceHeatLevel {
  return resolveEffectiveRomanceHeat(input)
}