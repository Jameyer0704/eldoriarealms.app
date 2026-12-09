import "server-only"
import type { TierId } from "./plans"
import type { BillingInterval } from "./plan-ids"
import { checkoutPlanId } from "./plan-ids"

function readPriceId(name: string): string {
  return process.env[name]?.trim() ?? ""
}

const PLAN_PRICE_ENV_MONTHLY: Record<TierId, string> = {
  basic: "STRIPE_PRICE_BASIC",
  medium: "STRIPE_PRICE_MEDIUM",
  advanced: "STRIPE_PRICE_ADVANCED",
  max: "STRIPE_PRICE_MAX",
}

const PLAN_PRICE_ENV_ANNUAL: Record<TierId, string> = {
  basic: "STRIPE_PRICE_BASIC_ANNUAL",
  medium: "STRIPE_PRICE_MEDIUM_ANNUAL",
  advanced: "STRIPE_PRICE_ADVANCED_ANNUAL",
  max: "STRIPE_PRICE_MAX_ANNUAL",
}

export function stripePriceId(id: TierId, interval: BillingInterval = "month"): string {
  const envName = interval === "year" ? PLAN_PRICE_ENV_ANNUAL[id] : PLAN_PRICE_ENV_MONTHLY[id]
  return readPriceId(envName)
}

/** Better Auth checkout plan id → Stripe price id. */
export function stripePriceIdForCheckoutPlan(checkoutPlan: string): string {
  const annual = checkoutPlan.endsWith("_annual")
  const tier = (annual ? checkoutPlan.slice(0, -"_annual".length) : checkoutPlan) as TierId
  return stripePriceId(tier, annual ? "year" : "month")
}

export function turnPackPriceId(): string {
  return readPriceId("STRIPE_PRICE_TURN_PACK")
}

export function checkoutReadyPlanIds(interval: BillingInterval = "month"): TierId[] {
  return (Object.keys(PLAN_PRICE_ENV_MONTHLY) as TierId[]).filter(
    (id) => stripePriceId(id, interval).length > 0,
  )
}

export function isCheckoutPlanReady(planId: string): boolean {
  const annual = planId.endsWith("_annual")
  const tier = (annual ? planId.slice(0, -"_annual".length) : planId) as TierId
  return stripePriceId(tier, annual ? "year" : "month").length > 0
}

export { checkoutPlanId }