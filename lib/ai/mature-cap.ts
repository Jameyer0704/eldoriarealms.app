import type { RomanceHeatLevel } from "@/lib/ai/mature-heat"

/** Max share of narration beats that may run at explicit heat in one tale / rolling window. */
export const EXPLICIT_NARRATION_BEAT_RATIO_CAP = 1 / 3

/** Rolling 30-day site-wide explicit turn share (law bot Legal gate). */
export const SITE_EXPLICIT_TURN_ALERT_RATIO = 0.08
export const SITE_EXPLICIT_TURN_THROTTLE_RATIO = 0.1

/** Calendar-month explicit-tagged page view share (Kansas-safe margin). */
export const SITE_EXPLICIT_PAGEVIEW_ALERT_RATIO = 0.08
export const SITE_EXPLICIT_PAGEVIEW_THROTTLE_RATIO = 0.1

export type TaleBeatHeatCounts = {
  rollingTotal: number
  rollingExplicit: number
  taleTotal: number
  taleExplicit: number
}

export const EMPTY_TALE_BEAT_COUNTS: TaleBeatHeatCounts = {
  rollingTotal: 0,
  rollingExplicit: 0,
  taleTotal: 0,
  taleExplicit: 0,
}

export type SiteExplicitMetrics = {
  rolling30DayTotalTurns: number
  rolling30DayExplicitTurns: number
  calendarMonthTotalPageViews: number
  calendarMonthExplicitPageViews: number
}

export const EMPTY_SITE_EXPLICIT_METRICS: SiteExplicitMetrics = {
  rolling30DayTotalTurns: 0,
  rolling30DayExplicitTurns: 0,
  calendarMonthTotalPageViews: 0,
  calendarMonthExplicitPageViews: 0,
}

export type SiteExplicitCapLevel = "ok" | "alert" | "throttle"

function safeShare(numerator: number, denominator: number): number {
  if (denominator <= 0 || numerator < 0) return 0
  return numerator / denominator
}

function capLevelForShare(
  share: number,
  alertRatio: number,
  throttleRatio: number,
): SiteExplicitCapLevel {
  if (share >= throttleRatio) return "throttle"
  if (share >= alertRatio) return "alert"
  return "ok"
}

export function siteExplicitTurnShare(metrics: SiteExplicitMetrics): number {
  return safeShare(metrics.rolling30DayExplicitTurns, metrics.rolling30DayTotalTurns)
}

export function siteExplicitPageViewShare(metrics: SiteExplicitMetrics): number {
  return safeShare(
    metrics.calendarMonthExplicitPageViews,
    metrics.calendarMonthTotalPageViews,
  )
}

export function evaluateSiteExplicitTurnCap(
  metrics: SiteExplicitMetrics,
): SiteExplicitCapLevel {
  return capLevelForShare(
    siteExplicitTurnShare(metrics),
    SITE_EXPLICIT_TURN_ALERT_RATIO,
    SITE_EXPLICIT_TURN_THROTTLE_RATIO,
  )
}

export function evaluateSiteExplicitPageViewCap(
  metrics: SiteExplicitMetrics,
): SiteExplicitCapLevel {
  return capLevelForShare(
    siteExplicitPageViewShare(metrics),
    SITE_EXPLICIT_PAGEVIEW_ALERT_RATIO,
    SITE_EXPLICIT_PAGEVIEW_THROTTLE_RATIO,
  )
}

export function evaluateSiteExplicitCaps(metrics: SiteExplicitMetrics): {
  turns: SiteExplicitCapLevel
  pageViews: SiteExplicitCapLevel
} {
  return {
    turns: evaluateSiteExplicitTurnCap(metrics),
    pageViews: evaluateSiteExplicitPageViewCap(metrics),
  }
}

export function siteExplicitThrottleActive(
  metrics: SiteExplicitMetrics = EMPTY_SITE_EXPLICIT_METRICS,
): boolean {
  const { turns, pageViews } = evaluateSiteExplicitCaps(metrics)
  return turns === "throttle" || pageViews === "throttle"
}

function addingExplicitWouldExceedRatio(explicit: number, total: number): boolean {
  if (total < 0 || explicit < 0) return true
  if (total === 0) return false
  return (explicit + 1) / (total + 1) > EXPLICIT_NARRATION_BEAT_RATIO_CAP
}

/** True when the next explicit narration beat would push either per-tale window over the cap. */
export function explicitBeatCapExceeded(counts: TaleBeatHeatCounts): boolean {
  return (
    addingExplicitWouldExceedRatio(counts.rollingExplicit, counts.rollingTotal) ||
    addingExplicitWouldExceedRatio(counts.taleExplicit, counts.taleTotal)
  )
}

export function applyExplicitBeatCap(
  heat: RomanceHeatLevel,
  counts: TaleBeatHeatCounts = EMPTY_TALE_BEAT_COUNTS,
  siteMetrics: SiteExplicitMetrics = EMPTY_SITE_EXPLICIT_METRICS,
): RomanceHeatLevel {
  if (heat !== "explicit") return heat
  if (siteExplicitThrottleActive(siteMetrics)) return "steamy"
  if (explicitBeatCapExceeded(counts)) return "steamy"
  return "explicit"
}