import {
  listEffectivePlans,
  tierHasFeature,
  type Plan,
  type TierFeature,
} from "@/lib/billing/plans"

export type FeatureLockPlan = Pick<Plan, "id" | "name" | "priceUsd">

const TIER_ORDER = ["basic", "medium", "advanced", "max"] as const

export function cheapestUnlockingPlanFromRows(
  plans: readonly FeatureLockPlan[],
  feature: TierFeature,
): FeatureLockPlan | null {
  for (const id of TIER_ORDER) {
    const plan = plans.find((row) => row.id === id)
    if (plan && tierHasFeature(plan.id, feature)) return plan
  }
  return null
}

/** Cheapest paid tier that unlocks a gated feature, using live server prices. */
export function cheapestUnlockingPlan(feature: TierFeature): FeatureLockPlan | null {
  return cheapestUnlockingPlanFromRows(listEffectivePlans(), feature)
}
