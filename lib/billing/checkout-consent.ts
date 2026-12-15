import "server-only"
import type Stripe from "stripe"
import { createHash, randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { checkoutConsentLog } from "@/lib/db/schema"
import { CHECKOUT_TERMS_VERSION } from "@/lib/legal/checkout-terms"
import { eldoriaCheckoutLegalHash } from "@/lib/legal/eldoria-terms-snapshot"
import {
  checkoutTermsCheckboxText,
  stripeSubmitMessage,
  stripeTermsAcceptanceMessage,
} from "@/lib/legal/checkout-consent-copy"
import { countryFromRequest } from "@/lib/geo/vercel-country"
import { clientIp } from "@/lib/security/rate-limit"
import { logger } from "@/lib/logger"
import { CHECKOUT_US_RESIDENT_CHECKBOX_TEXT } from "@/lib/legal/checkout-consent-copy"

export type CheckoutConsentInput = {
  consentTerms?: boolean
  consentUsResident?: boolean
  termsVersion?: string
  pageUrl?: string
  termsCheckboxText?: string
  usCheckboxText?: string
}

export type CheckoutConsentContext = {
  ipCountry: string | null
  termsCheckboxText: string
  usCheckboxText: string
  pageUrl: string | null
  userAgent: string | null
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
  opts: { subscription: boolean; submitMessage: string },
): Pick<
  Stripe.Checkout.SessionCreateParams,
  "consent_collection" | "custom_text" | "billing_address_collection"
> {
  return {
    billing_address_collection: "required",
    consent_collection: { terms_of_service: "required" },
    custom_text: {
      terms_of_service_acceptance: {
        message: stripeTermsAcceptanceMessage(opts.subscription),
      },
      submit: { message: opts.submitMessage },
    },
  }
}

export function validateCheckoutConsent(
  input: CheckoutConsentInput,
  req: Request,
  subscription: boolean,
): { ok: true; ctx: CheckoutConsentContext } | { ok: false; error: string } {
  if (input.consentTerms !== true || input.consentUsResident !== true) {
    return { ok: false, error: "You must agree to both checkout statements before paying." }
  }
  if (input.termsVersion !== CHECKOUT_TERMS_VERSION) {
    return { ok: false, error: "Terms have been updated. Refresh and try again." }
  }

  const expectedTerms = checkoutTermsCheckboxText(subscription)
  const termsText = input.termsCheckboxText?.trim() ?? ""
  const usText = input.usCheckboxText?.trim() ?? ""

  if (termsText !== expectedTerms || usText !== CHECKOUT_US_RESIDENT_CHECKBOX_TEXT) {
    return { ok: false, error: "Checkout text is out of date. Refresh and try again." }
  }

  return {
    ok: true,
    ctx: {
      ipCountry: countryFromRequest(req),
      termsCheckboxText: termsText,
      usCheckboxText: usText,
      pageUrl: input.pageUrl?.trim() || null,
      userAgent: req.headers.get("user-agent"),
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
  opts: { subscription: boolean; submitMessage: string },
): Promise<Stripe.Checkout.Session> {
  const extras = stripeCheckoutConsentExtras(resolveAppBaseUrl(req), opts)
  const withConsent: Stripe.Checkout.SessionCreateParams = {
    ...params,
    ...extras,
    billing_address_collection: params.billing_address_collection ?? extras.billing_address_collection,
    custom_text: {
      ...extras.custom_text,
      ...params.custom_text,
      submit: params.custom_text?.submit ?? extras.custom_text?.submit,
    },
  }
  try {
    return await stripe.checkout.sessions.create(withConsent)
  } catch (err) {
    if (!isMissingStripeTermsUrlError(err)) throw err
    logger.warn("stripe_checkout_terms_url_missing", {
      err: err instanceof Error ? err.message : String(err),
    })
    return stripe.checkout.sessions.create({
      ...params,
      billing_address_collection: params.billing_address_collection ?? "required",
      custom_text: {
        submit: { message: opts.submitMessage },
      },
    })
  }
}

export { stripeSubmitMessage }

export async function logCheckoutConsent(args: {
  req: Request
  userId: string | null
  offerKey: string
  priceLabel: string
  ctx: CheckoutConsentContext
  stripeSessionId?: string | null
}): Promise<string> {
  const id = randomUUID()
  await db.insert(checkoutConsentLog).values({
    id,
    userId: args.userId,
    termsVersion: CHECKOUT_TERMS_VERSION,
    termsTextHash: eldoriaCheckoutLegalHash(),
    offerKey: args.offerKey,
    priceLabel: args.priceLabel,
    ipCountry: args.ctx.ipCountry,
    stripeSessionId: args.stripeSessionId ?? null,
    ipHash: hashConsentIp(args.req),
    userAgent: args.ctx.userAgent,
    pageUrl: args.ctx.pageUrl,
    termsCheckboxText: args.ctx.termsCheckboxText,
    usCheckboxText: args.ctx.usCheckboxText,
    acceptedAt: new Date(),
  })
  return id
}

export async function attachCheckoutConsentStripeSession(
  consentLogId: string,
  stripeSessionId: string,
): Promise<void> {
  await db
    .update(checkoutConsentLog)
    .set({ stripeSessionId })
    .where(eq(checkoutConsentLog.id, consentLogId))
}

export async function updateCheckoutConsentBillingCountry(args: {
  stripeSessionId: string
  billingCountry: string
  flaggedNonUs: boolean
}): Promise<void> {
  await db
    .update(checkoutConsentLog)
    .set({
      billingCountry: args.billingCountry,
      ...(args.flaggedNonUs ? { flaggedNonUs: true } : {}),
    })
    .where(eq(checkoutConsentLog.stripeSessionId, args.stripeSessionId))
}