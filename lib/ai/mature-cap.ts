import type { RomanceHeatLevel } from "@/lib/ai/mature-heat"

/** Max share of narration beats that may run at explicit heat (strict: must stay at or below 1/3). */
export const EXPLICIT_NARRATION_BEAT_RATIO_CAP = 1 / 3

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

function addingExplicitWouldExceedRatio(explicit: number, total: number): boolean {
  if (total < 0 || explicit < 0) return true
  if (total === 0) return false
  return (explicit + 1) / (total + 1) > EXPLICIT_NARRATION_BEAT_RATIO_CAP
}

/** True when the next explicit narration beat would push either window over the cap. */
export function explicitBeatCapExceeded(counts: TaleBeatHeatCounts): boolean {
  return (
    addingExplicitWouldExceedRatio(counts.rollingExplicit, counts.rollingTotal) ||
    addingExplicitWouldExceedRatio(counts.taleExplicit, counts.taleTotal)
  )
}

export function applyExplicitBeatCap(
  heat: RomanceHeatLevel,
  counts: TaleBeatHeatCounts = EMPTY_TALE_BEAT_COUNTS,
): RomanceHeatLevel {
  if (heat !== "explicit") return heat
  if (explicitBeatCapExceeded(counts)) return "steamy"
  return "explicit"
}