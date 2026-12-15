import type { TierId } from "@/lib/billing/plans"

/** Shown as full cards on /pricing (Dec 15 revenue layout). */
export const PRICING_PRIMARY_TIER_IDS: TierId[] = ["basic", "medium", "advanced"]

/** Collapsed under “More plans”. */
export const PRICING_MORE_TIER_IDS: TierId[] = ["max"]

export function annualSavingsUsd(monthlyUsd: number, annualUsd: number): number {
  const raw = monthlyUsd * 12 - annualUsd
  return Math.max(0, Math.round(raw * 100) / 100)
}