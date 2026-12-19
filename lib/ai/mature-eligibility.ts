import { resolveEffectiveContentMode } from "@/lib/ai/content-mode"
import type { SiteExplicitMetrics, TaleBeatHeatCounts } from "@/lib/ai/mature-cap"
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
  if (input.isGuest) return false
  if (!input.isAdult) return false
  if (!input.accountMatureOptIn) return false
  if (!input.hasRecordedMatureAttestation) return false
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
  if (!explicitTextAllowed(input.req)) return false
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