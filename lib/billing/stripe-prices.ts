import "server-only"
import type { TierId } from "./plans"

/**
 * Stripe Price ids. Read at request time so a deploy can point at test or live
 * prices without a code change. There is intentionally no baked-in fallback:
 * the old fallbacks were live-mode price ids, and Checkout rejects them when
 * the secret key is a test key ("No such price").
 */
function readPriceId(name: string): string {
  return process.env[name]?.trim() ?? ""
}

const PLAN_PRICE_ENV: Record<TierId, string> = {
  basic: "STRIPE_PRICE_BASIC",
  medium: "STRIPE_PRICE_MEDIUM",
  advanced: "STRIPE_PRICE_ADVANCED",
  max: "STRIPE_PRICE_MAX",
}

export function stripePriceId(id: TierId): string {
  return readPriceId(PLAN_PRICE_ENV[id])
}

export function turnPackPriceId(): string {
  return readPriceId("STRIPE_PRICE_TURN_PACK")
}

/** Plans that can actually open Checkout. Empty string means "not configured". */
export function checkoutReadyPlanIds(): TierId[] {
  return (Object.keys(PLAN_PRICE_ENV) as TierId[]).filter((id) => stripePriceId(id).length > 0)
}
