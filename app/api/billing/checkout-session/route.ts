import { NextResponse } from "next/server"
import Stripe from "stripe"
import { eq } from "drizzle-orm"
import { getAuthSession } from "@/lib/auth"
import { checkoutPlanId, type BillingInterval } from "@/lib/billing/plan-ids"
import { TURN_PACK, getPlan, type TierId } from "@/lib/billing/plans"
import { turnPackPriceId, stripePriceId } from "@/lib/billing/stripe-prices"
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

type Body =
  | ({ kind: "pack"; returnUrl: string } & CheckoutConsentInput)
  | ({ kind: "plan"; tierId: TierId; interval: BillingInterval; returnUrl: string } & CheckoutConsentInput)

export async function POST(req: Request) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin
  if (usPurchaseGeoBlocked(req)) return usPurchaseBlockedResponse()

  const session = await getAuthSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Sign in to continue" }, { status: 401 })
  }

  const secret = process.env.STRIPE_SECRET_KEY
  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  if (!secret || !publishableKey) {
    return NextResponse.json({ error: "Checkout is not configured yet" }, { status: 503 })
  }

  let body: Body
  try {
    body = (await req.json()) as Body
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }

  const subscriptionFlow = body.kind === "plan"
  const consent = validateCheckoutConsent(body, req, subscriptionFlow)
  if (!consent.ok) {
    return NextResponse.json({ error: consent.error }, { status: 400 })
  }

  const [row] = await db
    .select({ stripeCustomerId: user.stripeCustomerId, email: user.email })
    .from(user)
    .where(eq(user.id, session.user.id))

  const stripe = new Stripe(secret)
  const returnUrl = body.returnUrl?.startsWith("http") ? body.returnUrl : `${process.env.BETTER_AUTH_URL ?? new URL(req.url).origin}/game`

  try {
    if (body.kind === "pack") {
      const priceId = turnPackPriceId()
      if (!priceId) return NextResponse.json({ error: "Turn pack unavailable" }, { status: 503 })

      const submitMessage = stripeSubmitMessage({
        amountLabel: `$${TURN_PACK.priceUsd}`,
        interval: "once",
      })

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
      } catch (err) {
        logger.error("checkout_consent_log_failed", {
          err: err instanceof Error ? err.message : String(err),
        })
        return NextResponse.json({ error: "Could not record checkout consent" }, { status: 502 })
      }

      const checkout = await createStripeCheckoutSession(
        stripe,
        {
          mode: "payment",
          ui_mode: "embedded",
          redirect_on_completion: "if_required",
          return_url: returnUrl,
          line_items: [{ price: priceId, quantity: 1 }],
          client_reference_id: session.user.id,
          metadata: {
            kind: "turn_pack",
            userId: session.user.id,
            turns: String(TURN_PACK.turns),
          },
          ...(row?.stripeCustomerId
            ? { customer: row.stripeCustomerId }
            : { customer_email: row?.email ?? session.user.email, customer_creation: "always" }),
        },
        req,
        { subscription: false, submitMessage },
      )
      try {
        await attachCheckoutConsentStripeSession(consentLogId, checkout.id)
      } catch (err) {
        logger.error("checkout_consent_session_attach_failed", {
          err: err instanceof Error ? err.message : String(err),
        })
        return NextResponse.json({ error: "Could not record checkout consent" }, { status: 502 })
      }
      if (!checkout.client_secret) {
        return NextResponse.json({ error: "Could not start checkout" }, { status: 502 })
      }
      return NextResponse.json({
        clientSecret: checkout.client_secret,
        publishableKey,
        sessionId: checkout.id,
      })
    }

    const priceId = stripePriceId(body.tierId, body.interval)
    if (!priceId) {
      return NextResponse.json({ error: "That plan is not available yet" }, { status: 503 })
    }
    const planName = checkoutPlanId(body.tierId, body.interval)
    const plan = getPlan(body.tierId)
    const priceUsd = body.interval === "year" ? plan?.annualPriceUsd : plan?.priceUsd
    const submitMessage = stripeSubmitMessage({
      amountLabel: priceUsd != null ? `$${priceUsd}` : "See price",
      interval: body.interval === "year" ? "year" : "month",
    })

    let consentLogId: string
    try {
      consentLogId = await logCheckoutConsent({
        req,
        userId: session.user.id,
        offerKey: planName,
        priceLabel: priceId,
        ctx: consent.ctx,
        stripeSessionId: null,
      })
    } catch (err) {
      logger.error("checkout_consent_log_failed", {
        err: err instanceof Error ? err.message : String(err),
      })
      return NextResponse.json({ error: "Could not record checkout consent" }, { status: 502 })
    }

    const checkout = await createStripeCheckoutSession(
      stripe,
      {
        mode: "subscription",
        ui_mode: "embedded",
        redirect_on_completion: "if_required",
        return_url: returnUrl,
        line_items: [{ price: priceId, quantity: 1 }],
        client_reference_id: session.user.id,
        subscription_data: {
          metadata: { app: "eldoria", checkoutPlan: planName },
        },
        metadata: { app: "eldoria", checkoutPlan: planName },
        ...(row?.stripeCustomerId
          ? { customer: row.stripeCustomerId }
          : { customer_email: row?.email ?? session.user.email }),
      },
      req,
      { subscription: true, submitMessage },
    )
    try {
      await attachCheckoutConsentStripeSession(consentLogId, checkout.id)
    } catch (err) {
      logger.error("checkout_consent_session_attach_failed", {
        err: err instanceof Error ? err.message : String(err),
      })
      return NextResponse.json({ error: "Could not record checkout consent" }, { status: 502 })
    }
    if (!checkout.client_secret) {
      return NextResponse.json({ error: "Could not start checkout" }, { status: 502 })
    }
    return NextResponse.json({
      clientSecret: checkout.client_secret,
      publishableKey,
      sessionId: checkout.id,
    })
  } catch (err) {
    logger.error("embedded_checkout_failed", { err: err instanceof Error ? err.message : String(err) })
    return NextResponse.json({ error: "Could not start checkout" }, { status: 502 })
  }
}