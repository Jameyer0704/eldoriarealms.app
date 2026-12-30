import { resolveEffectiveContentMode } from "@/lib/ai/content-mode"
import { perTaleExplicitCooldownBlocked, type PerTaleExplicitCooldownState, type SiteExplicitMetrics, type TaleBeatHeatCounts } from "@/lib/ai/mature-cap"
import { explicitTextAllowed, type RegionGateRequest } from "@/lib/ai/mature-explicit-gate"
import type { RomanceHeatLevel } from "@/lib/ai/mature-heat"
import { clampRequestedHeat, resolveEffectiveRomanceHeat } from "@/lib/ai/mature-heat"

export type EffectiveContentMode = "mature" | "standard"

export type MatureAccessInput = {
  isGuest: boolean
  isAdult: boolean
  /** Server-side account opt-in (user row); guests never set this. */
  accountMatureOptIn: boolean
  /** Recorded 18+ attestation on the account (version + timestamp); later stream persists this. */
  hasRecordedMatureAttestation: boolean
  sessionContentMode: string | null | undefined
  requestedHeat?: RomanceHeatLevel | string | null | undefined
  fadeToBlack?: boolean
  req?: RegionGateRequest
  beatCounts?: TaleBeatHeatCounts
  siteMetrics?: SiteExplicitMetrics
  /** Trusted server counters only. Never derive these from player text or client claims. */
  pacing?: PerTaleExplicitCooldownState
}

/**
 * Mature narration requires sign-in, 18+ DOB, account opt-in, recorded attestation, and mature session.
 */
export function isMatureNarrationEligible(input: {
  isGuest: boolean
  isAdult: boolean
  accountMatureOptIn: boolean
  hasRecordedMatureAttestation: boolean
  sessionContentMode: string | null | undefined
}): boolean {
  if (input.isGuest !== false || input.isAdult !== true) return false
  if (input.accountMatureOptIn !== true || input.hasRecordedMatureAttestation !== true) return false
  return (
    resolveEffectiveContentMode({
      sessionContentMode: input.sessionContentMode,
      isAdult: input.isAdult,
    }) === "mature"
  )
}

/** Wraps legacy `resolveEffectiveContentMode` with opt-in + attestation requirements. */
export function resolveStrictEffectiveContentMode(input: {
  sessionContentMode: string | null | undefined
  isGuest: boolean
  isAdult: boolean
  accountMatureOptIn: boolean
  hasRecordedMatureAttestation: boolean
}): EffectiveContentMode {
  return isMatureNarrationEligible(input) ? "mature" : "standard"
}

/**
 * Explicit heat: legal flag + env, mature eligibility chain, US region, and per-tale cap.
 * Any mature prerequisite failure → closed-door; explicit-only failures → steamy.
 */
export function isExplicitHeatEligible(input: MatureAccessInput): boolean {
  if (!isMatureNarrationEligible(input)) return false
  if (input.fadeToBlack || !explicitTextAllowed(input.req)) return false
  if (!input.pacing || perTaleExplicitCooldownBlocked(input.pacing)) return false
  const counts = input.beatCounts
  const metrics = input.siteMetrics
  if (!counts || !metrics) return false
  const valid = (total: number, explicit: number) => Number.isSafeInteger(total) &&
    Number.isSafeInteger(explicit) && explicit >= 0 && explicit <= total
  if (!valid(counts.taleTotal, counts.taleExplicit) || !valid(counts.rollingTotal, counts.rollingExplicit) ||
      !valid(metrics.rolling30DayTotalTurns, metrics.rolling30DayExplicitTurns) ||
      !valid(metrics.calendarMonthTotalPageViews, metrics.calendarMonthExplicitPageViews)) return false
  return (
    clampRequestedHeat("explicit", input.req, input.beatCounts, input.siteMetrics) ===
    "explicit"
  )
}

/**
 * Server resolver: effective romance heat.
 */
export function resolveMatureAccess(input: MatureAccessInput): RomanceHeatLevel {
  if (!isMatureNarrationEligible(input)) return "closed-door"

  if (input.fadeToBlack) return "closed-door"
  if (input.requestedHeat === "explicit") return isExplicitHeatEligible(input) ? "explicit" : "steamy"

  return resolveEffectiveRomanceHeat({
    isGuest: false,
    isAdult: true,
    accountOptIn: true,
    sessionContentMode: "mature",
    requestedHeat: input.requestedHeat,
    fadeToBlack: input.fadeToBlack,
    req: input.req,
    beatCounts: input.beatCounts,
    siteMetrics: input.siteMetrics,
  })
}

/** @deprecated Use `resolveMatureAccess`. */
export function resolvePlayerRomanceHeat(input: MatureAccessInput): RomanceHeatLevel {
  return resolveMatureAccess(input)
}

export function effectiveHeatAfterExplicitGate(
  heat: RomanceHeatLevel,
  req?: RegionGateRequest,
  beatCounts?: TaleBeatHeatCounts,
  siteMetrics?: SiteExplicitMetrics,
): RomanceHeatLevel {
  return clampRequestedHeat(heat, req, beatCounts, siteMetrics)
}