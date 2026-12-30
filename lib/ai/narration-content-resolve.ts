import { resolveEffectiveContentMode, type MatureCraft } from "@/lib/ai/content-mode"
import {
  EMPTY_SITE_EXPLICIT_METRICS,
  EMPTY_TALE_BEAT_COUNTS,
  siteExplicitThrottleActive,
  type PerTaleExplicitCooldownState,
  type SiteExplicitMetrics,
  type TaleBeatHeatCounts,
} from "@/lib/ai/mature-cap"
import { explicitTextAllowed, type RegionGateRequest } from "@/lib/ai/mature-explicit-gate"
import {
  isMatureNarrationEligible,
  resolveMatureAccess,
} from "@/lib/ai/mature-eligibility"
import type { RomanceHeatLevel } from "@/lib/ai/mature-heat"
import { EXPLICIT_BLOCKED_STATES } from "@/lib/ai/explicit-state-blocklist"
import { readGeoFromRequest } from "@/lib/ai/mature-region"
import { MATURE_EXPLICIT_HEAT_UNAVAILABLE_NOTICE } from "@/lib/ai/mature-attestation-copy"
import { tableNarrationMode } from "@/lib/game/party-gate"

export const EXPLICIT_TEXT_STATE_UNAVAILABLE_NOTICE =
  "Explicit text is unavailable in your state. Your story continues at Steamy."

export const EXPLICIT_SITE_THROTTLE_NOTICE =
  "Explicit scenes are resting right now. Your story continues at Steamy."

export type NarrationContentContext = {
  contentMode: "mature" | "standard"
  romanceHeat: RomanceHeatLevel
  regionReq: RegionGateRequest
  beatCounts: TaleBeatHeatCounts
  siteMetrics: SiteExplicitMetrics
  heatNotice?: string
}

export function resolveNarrationContentContext(input: {
  isGuest: boolean
  isAdult: boolean
  accountMatureOptIn: boolean
  hasRecordedMatureAttestation: boolean
  sessionContentMode: string | null | undefined
  everySeatAdult: boolean
  actorAdult: boolean
  craft?: MatureCraft | null
  regionReq: RegionGateRequest
  beatCounts?: TaleBeatHeatCounts
  siteMetrics?: SiteExplicitMetrics
  pacing?: PerTaleExplicitCooldownState
}): NarrationContentContext {
  const atTable =
    tableNarrationMode({
      contentMode: input.sessionContentMode,
      everySeatAdult: input.everySeatAdult,
      actorAdult: input.actorAdult,
    }) === "mature"

  const sessionMature =
    resolveEffectiveContentMode({
      sessionContentMode: input.sessionContentMode,
      isAdult: input.isAdult,
    }) === "mature"

  const eligible =
    atTable &&
    sessionMature &&
    isMatureNarrationEligible({
      isGuest: input.isGuest,
      isAdult: input.isAdult,
      accountMatureOptIn: input.accountMatureOptIn,
      hasRecordedMatureAttestation: input.hasRecordedMatureAttestation,
      sessionContentMode: input.sessionContentMode,
    })

  const contentMode: "mature" | "standard" = eligible ? "mature" : "standard"
  if (!eligible) {
    return {
      contentMode: "standard",
      romanceHeat: "closed-door",
      regionReq: input.regionReq,
      beatCounts: input.beatCounts ?? EMPTY_TALE_BEAT_COUNTS,
      siteMetrics: input.siteMetrics ?? EMPTY_SITE_EXPLICIT_METRICS,
    }
  }

  const requestedHeat = input.craft?.heat ?? "closed-door"
  const romanceHeat = resolveMatureAccess({
    isGuest: false,
    isAdult: true,
    accountMatureOptIn: true,
    hasRecordedMatureAttestation: true,
    sessionContentMode: "mature",
    requestedHeat,
    fadeToBlack: input.craft?.fadeToBlack ?? false,
    req: input.regionReq,
    beatCounts: input.beatCounts,
    siteMetrics: input.siteMetrics,
    pacing: input.pacing,
  })

  let heatNotice: string | undefined
  if (requestedHeat === "explicit" && romanceHeat === "steamy") {
    const geo = readGeoFromRequest(input.regionReq)
    const blocked = new Set(EXPLICIT_BLOCKED_STATES.map((s) => s.toUpperCase()))
    const ipStateBlocked =
      geo.country === "US" && !!geo.region && blocked.has(geo.region.toUpperCase())
    const billingStateBlocked =
      !!geo.stripeBillingState && blocked.has(geo.stripeBillingState.toUpperCase())
    if (ipStateBlocked || billingStateBlocked) {
      heatNotice = EXPLICIT_TEXT_STATE_UNAVAILABLE_NOTICE
    } else if (siteExplicitThrottleActive(input.siteMetrics)) {
      heatNotice = EXPLICIT_SITE_THROTTLE_NOTICE
    } else if (!explicitTextAllowed(input.regionReq)) {
      heatNotice = MATURE_EXPLICIT_HEAT_UNAVAILABLE_NOTICE
    } else {
      heatNotice = MATURE_EXPLICIT_HEAT_UNAVAILABLE_NOTICE
    }
  }

  return {
    contentMode,
    romanceHeat,
    regionReq: input.regionReq,
    beatCounts: input.beatCounts ?? EMPTY_TALE_BEAT_COUNTS,
    siteMetrics: input.siteMetrics ?? EMPTY_SITE_EXPLICIT_METRICS,
    heatNotice,
  }
}