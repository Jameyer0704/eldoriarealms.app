import { requestSiteOrigin } from "@/lib/seo/default-origin"
import { NextResponse } from "next/server"
import Stripe from "stripe"
import { eq } from "drizzle-orm"
import { getAuthSession } from "@/lib/auth"
import { getEffectiveTurnPack } from "@/lib/billing/plans"
import { turnPackPriceId } from "@/lib/billing/stripe-prices"
import {
  attachCheckoutConsentStripeSession,
  createStripeCheckoutSession,
  logCheckoutConsent,
  stripeSubmitMessage,
  validateCheckoutConsent,
  type CheckoutConsentInput,
} from "@/lib/billing/checkout-consent"
import { db } from "@/lib/db/index"
import { user } from "@/lib/db/schema"
import { rejectCrossOrigin } from "@/lib/security/origin"
import { logger } from "@/lib/logger"
import { usPurchaseBlockedResponse, usPurchaseGeoBlocked } from "@/lib/billing/us-purchase"

export const dynamic = "force-dynamic"

function integrationLabel(flow: string): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz"
  let suffix = ""
  for (let i = 0; i < 8; i += 1) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return `eldoria_${flow}_${suffix}`
}

type Body = CheckoutConsentInput

/**
 * One-time turn pack. Subscriptions go through Better Auth; this is a
 * Checkout Session in payment mode. Fulfillment happens in the webhook, not
 * on the success URL.
 */
export async function POST(req: Request) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin
  if (usPurchaseGeoBlocked(req)) return usPurchaseBlockedResponse()

  const session = await getAuthSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Sign in to buy a turn pack" }, { status: 401 })
  }

  let body: Body = {}
  try {
    const raw = await req.json()
    if (raw && typeof raw === "object") body = raw as Body
  } catch {
    body = {}
  }

  const consent = validateCheckoutConsent(body, req, false)
  if (!consent.ok) {
    return NextResponse.json({ error: consent.error }, { status: 400 })
  }

  const turnPack = getEffectiveTurnPack()
  const priceId = turnPackPriceId()
  const secret = process.env.STRIPE_SECRET_KEY
  if (!priceId || !secret) {
    return NextResponse.json({ error: "Turn packs aren't available yet" }, { status: 503 })
  }

  const [row] = await db
    .select({ stripeCustomerId: user.stripeCustomerId, email: user.email })
    .from(user)
    .where(eq(user.id, session.user.id))

  const origin = requestSiteOrigin(req.url)
  const stripe = new Stripe(secret)

  const params: Stripe.Checkout.SessionCreateParams = {
    mode: "payment",
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${origin}/account?pack=success`,
    cancel_url: `${origin}/pricing`,
    client_reference_id: session.user.id,
    metadata: {
      kind: "turn_pack",
      userId: session.user.id,
      turns: String(turnPack.turns),
    },
  }

  const withLabel = params as Stripe.Checkout.SessionCreateParams & {
    integration_identifier?: string
  }
  if (stripeSupportsIntegrationIdentifier()) {
    withLabel.integration_identifier = integrationLabel("turn_pack")
  }

  if (row?.stripeCustomerId) {
    params.customer = row.stripeCustomerId
  } else if (row?.email) {
    params.customer_email = row.email
    params.customer_creation = "always"
  }

  try {
    let consentLogId: string
    try {
      consentLogId = await logCheckoutConsent({
        req,
        userId: session.user.id,
        offerKey: "turn_pack",
        priceLabel: priceId,
        ctx: consent.ctx,
        stripeSessionId: null,
      })
    } catch (logErr) {
      logger.error("checkout_consent_log_failed", {
        err: logErr instanceof Error ? logErr.message : String(logErr),
      })
      return NextResponse.json({ error: "Could not record checkout consent" }, { status: 502 })
    }

    const checkout = await createStripeCheckoutSession(stripe, params, req, {
      subscription: false,
      submitMessage: stripeSubmitMessage({
        amountLabel: `$${turnPack.priceUsd}`,
        interval: "once",
      }),
    })
    try {
      await attachCheckoutConsentStripeSession(consentLogId, checkout.id)
    } catch (logErr) {
      logger.error("checkout_consent_session_attach_failed", {
        err: logErr instanceof Error ? logErr.message : String(logErr),
      })
      return NextResponse.json({ error: "Could not record checkout consent" }, { status: 502 })
    }
    if (!checkout.url) {
      return NextResponse.json({ error: "Could not start checkout" }, { status: 502 })
    }
    return NextResponse.json({ url: checkout.url })
  } catch (err) {
    logger.error("turn_pack_checkout_failed", {
      err: err instanceof Error ? err.message : String(err),
    })
    return NextResponse.json({ error: "Could not start checkout" }, { status: 502 })
  }
}

function stripeSupportsIntegrationIdentifier(): boolean {
  const version = Stripe.API_VERSION ?? ""
  return version >= "2026-03-25"
}