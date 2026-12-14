import "server-only"
import type Stripe from "stripe"
import { randomUUID } from "node:crypto"
import { db } from "@/lib/db/index"
import { checkoutConsentLog } from "@/lib/db/schema"
import { CHECKOUT_TERMS_VERSION } from "@/lib/legal/checkout-terms"
import { countryFromRequest, requiresWithdrawalWaiver } from "@/lib/geo/vercel-country"
import { logger } from "@/lib/logger"

export type CheckoutConsentInput = {
  consent?: boolean
  termsVersion?: string
}

export type CheckoutConsentContext = {
  country: string | null
  withdrawalWaiver: boolean
}

export function validateCheckoutConsent(
  input: CheckoutConsentInput,
  req: Request,
): { ok: true; ctx: CheckoutConsentContext } | { ok: false; error: string } {
  if (input.consent !== true) {
    return { ok: false, error: "You must agree to the Terms before checkout." }
  }
  if (input.termsVersion !== CHECKOUT_TERMS_VERSION) {
    return { ok: false, error: "Terms have been updated. Refresh and try again." }
  }
  const country = countryFromRequest(req)
  return {
    ok: true,
    ctx: {
      country,
      withdrawalWaiver: requiresWithdrawalWaiver(country),
    },
  }
}

export function stripeConsentCollectionParams(): Pick<
  Stripe.Checkout.SessionCreateParams,
  "consent_collection"
> {
  return { consent_collection: { terms_of_service: "required" } }
}

function isMissingStripeTermsUrlError(err: unknown): boolean {
  if (!(err instanceof Error)) return false
  const msg = err.message.toLowerCase()
  return (
    msg.includes("terms of service") ||
    msg.includes("terms_of_service") ||
    msg.includes("business settings")
  )
}

/** Adds Stripe TOS consent when configured; retries without it if the Dashboard URL is missing. */
export async function createStripeCheckoutSession(
  stripe: Stripe,
  params: Stripe.Checkout.SessionCreateParams,
): Promise<Stripe.Checkout.Session> {
  const withConsent: Stripe.Checkout.SessionCreateParams = {
    ...params,
    ...stripeConsentCollectionParams(),
  }
  try {
    return await stripe.checkout.sessions.create(withConsent)
  } catch (err) {
    if (!isMissingStripeTermsUrlError(err)) throw err
    logger.warn("stripe_checkout_terms_url_missing", {
      err: err instanceof Error ? err.message : String(err),
    })
    return stripe.checkout.sessions.create(params)
  }
}

export async function logCheckoutConsent(args: {
  userId: string
  offerKey: string
  priceLabel: string
  ctx: CheckoutConsentContext
}): Promise<void> {
  await db.insert(checkoutConsentLog).values({
    id: randomUUID(),
    userId: args.userId,
    termsVersion: CHECKOUT_TERMS_VERSION,
    offerKey: args.offerKey,
    priceLabel: args.priceLabel,
    countryCode: args.ctx.country,
    withdrawalWaiver: args.ctx.withdrawalWaiver,
    consentedAt: new Date(),
  })
}