import type { TierId } from "./plans"

export type BillingInterval = "month" | "year"

const ANNUAL_SUFFIX = "_annual"

/** Stripe / Better Auth subscription plan id for checkout. */
export function checkoutPlanId(tierId: TierId, interval: BillingInterval): string {
  return interval === "year" ? `${tierId}${ANNUAL_SUFFIX}` : tierId
}

/** Map stored subscription.plan to a tier id (basic, medium, …). */
export function tierIdFromSubscriptionPlan(plan: string): TierId | null {
  const base = plan.endsWith(ANNUAL_SUFFIX) ? plan.slice(0, -ANNUAL_SUFFIX.length) : plan
  if (base === "basic" || base === "medium" || base === "advanced" || base === "max") return base
  return null
}

export function isAnnualSubscriptionPlan(plan: string): boolean {
  return plan.endsWith(ANNUAL_SUFFIX)
}