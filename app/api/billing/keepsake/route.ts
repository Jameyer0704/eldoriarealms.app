import { requestSiteOrigin } from "@/lib/seo/default-origin"
import { NextResponse } from "next/server"
import Stripe from "stripe"
import { eq } from "drizzle-orm"
import { getAuthSession } from "@/lib/auth"
import {
  KEEPSAKE_TURN_MARKERS,
  keepsakePackById,
  productsGrantedByKeepsakePack,
  type KeepsakePackId,
} from "@/lib/billing/cosmetics"
import { keepsakeCheckoutPriceId } from "@/lib/billing/stripe-prices"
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

const PACK_IDS = new Set<KeepsakePackId>([
  "portrait_styles",
  "journal_themes",
  "hero_outfits",
  "keepsake_bundle",
])

type Body = CheckoutConsentInput & {
  packId?: string
}

export async function POST(req: Request) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin
  if (usPurchaseGeoBlocked(req)) return usPurchaseBlockedResponse()

  const session = await getAuthSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Sign in to buy a keepsake pack" }, { status: 401 })
  }

  let body: Body
  try {
    body = (await req.json()) as Body
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }

  const consent = validateCheckoutConsent(body, req, false)
  if (!consent.ok) {
    return NextResponse.json({ error: consent.error }, { status: 400 })
  }

  const packId = body.packId as KeepsakePackId | undefined
  if (!packId || !PACK_IDS.has(packId)) {
    return NextResponse.json({ error: "Unknown keepsake pack" }, { status: 400 })
  }

  const pack = keepsakePackById(packId)
  if (!pack) {
    return NextResponse.json({ error: "Unknown keepsake pack" }, { status: 400 })
  }

  const priceId = keepsakeCheckoutPriceId(packId)
  const secret = process.env.STRIPE_SECRET_KEY
  if (!priceId || !secret) {
    return NextResponse.json({ error: "This keepsake is not available yet" }, { status: 503 })
  }

  const [row] = await db
    .select({ stripeCustomerId: user.stripeCustomerId, email: user.email })
    .from(user)
    .where(eq(user.id, session.user.id))

  const origin = requestSiteOrigin(req.url)
  const stripe = new Stripe(secret)
  const markerTurns = KEEPSAKE_TURN_MARKERS[packId]

  const params: Stripe.Checkout.SessionCreateParams = {
    mode: "payment",
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${origin}/account?keepsake=success`,
    cancel_url: `${origin}/pricing#keepsakes`,
    client_reference_id: session.user.id,
    metadata: {
      kind: "keepsake_pack",
      userId: session.user.id,
      product: packId,
      markerTurns: String(markerTurns),
      grants: productsGrantedByKeepsakePack(packId).join(","),
    },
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
        offerKey: `keepsake:${packId}`,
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
        amountLabel: `$${pack.priceUsd}`,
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
    logger.error("keepsake_checkout_failed", {
      packId,
      err: err instanceof Error ? err.message : String(err),
    })
    return NextResponse.json({ error: "Could not start checkout" }, { status: 502 })
  }
}