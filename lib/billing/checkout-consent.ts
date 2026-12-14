import "server-only"
import type Stripe from "stripe"
import { createHash, randomUUID } from "node:crypto"
import { db } from "@/lib/db/index"
import { checkoutConsentLog } from "@/lib/db/schema"
import { CHECKOUT_TERMS_VERSION } from "@/lib/legal/checkout-terms"
import { countryFromRequest, requiresWithdrawalWaiver } from "@/lib/geo/vercel-country"
import { clientIp } from "@/lib/security/rate-limit"
import { logger } from "@/lib/logger"

export type CheckoutConsentInput = {
  consent?: boolean
  termsVersion?: string
}

export type CheckoutConsentContext = {
  country: string | null
  withdrawalWaiver: boolean
}

function consentIpSalt(): string {
  const salt = process.env.CONSENT_IP_SALT?.trim() || process.env.BETTER_AUTH_SECRET?.trim()
  if (!salt) {
    throw new Error("CONSENT_IP_SALT or BETTER_AUTH_SECRET must be set to hash checkout consent IPs")
  }
  return salt
}

export function hashConsentIp(req: Request): string {
  const ip = clientIp(req)
  return createHash("sha256").update(`${ip}:${consentIpSalt()}`, "utf8").digest("hex")
}

export function resolveAppBaseUrl(req: Request): string {
  const fromEnv = process.env.BETTER_AUTH_URL?.trim()
  if (fromEnv) return fromEnv.replace(/\/$/, "")
  return new URL(req.url).origin.replace(/\/$/, "")
}

export function stripeCheckoutConsentExtras(
  baseUrl: string,
): Pick<Stripe.Checkout.SessionCreateParams, "consent_collection" | "custom_text"> {
  const termsUrl = `${baseUrl.replace(/\/$/, "")}/terms`
  return {
    consent_collection: { terms_of_service: "required" },
    custom_text: {
      terms_of_service_acceptance: {
        message: `I agree to the [Eldoria Terms of Service](${termsUrl}). All sales are final.`,
      },
    },
  }
}

export function stripeConsentCollectionParams(): Pick<
  Stripe.Checkout.SessionCreateParams,
  "consent_collection" | "custom_text"
> {
  const fallback = process.env.BETTER_AUTH_URL?.trim() || "https://eldoria.app"
  return stripeCheckoutConsentExtras(fallback)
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
  req: Request,
): Promise<Stripe.Checkout.Session> {
  const extras = stripeCheckoutConsentExtras(resolveAppBaseUrl(req))
  const withConsent: Stripe.Checkout.SessionCreateParams = {
    ...params,
    ...extras,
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
  req: Request
  userId: string | null
  offerKey: string
  priceLabel: string
  ctx: CheckoutConsentContext
  stripeSessionId?: string | null
}): Promise<void> {
  await db.insert(checkoutConsentLog).values({
    id: randomUUID(),
    userId: args.userId,
    termsVersion: CHECKOUT_TERMS_VERSION,
    offerKey: args.offerKey,
    priceLabel: args.priceLabel,
    countryCode: args.ctx.country,
    withdrawalWaiver: args.ctx.withdrawalWaiver,
    stripeSessionId: args.stripeSessionId ?? null,
    ipHash: hashConsentIp(args.req),
    acceptedAt: new Date(),
  })
}