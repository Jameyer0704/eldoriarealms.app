import "server-only"
import type { TierId } from "./plans"
import type { BillingInterval } from "./plan-ids"
import { checkoutPlanId } from "./plan-ids"
import {
  effectiveStripePriceId,
  effectiveTurnPackPriceId,
  keepsakePackPriceId,
  stripePriceIdLegacy,
  stripePriceIdV2,
  tierIdFromStripePriceId,
} from "./stripe-price-catalog"
import type { KeepsakePackId } from "./cosmetics"

export function stripePriceId(id: TierId, interval: BillingInterval = "month"): string {
  return effectiveStripePriceId(id, interval)
}

/** Better Auth checkout plan id → Stripe price id. */
export function stripePriceIdForCheckoutPlan(checkoutPlan: string): string {
  const annual = checkoutPlan.endsWith("_annual")
  const tier = (annual ? checkoutPlan.slice(0, -"_annual".length) : checkoutPlan) as TierId
  return stripePriceId(tier, annual ? "year" : "month")
}

export function turnPackPriceId(): string {
  return effectiveTurnPackPriceId()
}

export function checkoutReadyPlanIds(interval: BillingInterval = "month"): TierId[] {
  return (["basic", "medium", "advanced", "max"] as TierId[]).filter(
    (id) => stripePriceId(id, interval).length > 0,
  )
}

export function isCheckoutPlanReady(planId: string): boolean {
  const annual = planId.endsWith("_annual")
  const tier = (annual ? planId.slice(0, -"_annual".length) : planId) as TierId
  return stripePriceId(tier, annual ? "year" : "month").length > 0
}

export function keepsakeCheckoutPriceId(id: KeepsakePackId): string {
  return keepsakePackPriceId(id)
}

export {
  checkoutPlanId,
  stripePriceIdV2,
  stripePriceIdLegacy,
  tierIdFromStripePriceId,
}