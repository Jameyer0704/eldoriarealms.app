import { NextResponse } from "next/server"
import { getAuthSession } from "@/lib/auth"
import { auth } from "@/lib/auth-server"
import { rejectCrossOrigin } from "@/lib/security/origin"
import { logger } from "@/lib/logger"
import { isCheckoutPlanReady } from "@/lib/billing/stripe-prices"
import { stripePriceIdForCheckoutPlan } from "@/lib/billing/stripe-prices"
import {
  attachCheckoutConsentStripeSession,
  logCheckoutConsent,
  validateCheckoutConsent,
  type CheckoutConsentInput,
} from "@/lib/billing/checkout-consent"
import { usPurchaseBlockedResponse, usPurchaseGeoBlocked } from "@/lib/billing/us-purchase"

export const dynamic = "force-dynamic"

type Body = CheckoutConsentInput & {
  plan?: string
  annual?: boolean
  successUrl?: string
  cancelUrl?: string
}

function stripeSessionIdFromUpgradeResult(result: unknown): string | null {
  if (!result || typeof result !== "object") return null
  if ("id" in result && typeof (result as { id: unknown }).id === "string") {
    return (result as { id: string }).id
  }
  return null
}

export async function POST(req: Request) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin
  if (usPurchaseGeoBlocked(req)) return usPurchaseBlockedResponse()

  const session = await getAuthSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Sign in to continue" }, { status: 401 })
  }

  let body: Body
  try {
    body = (await req.json()) as Body
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }

  const consent = validateCheckoutConsent(body, req, true)
  if (!consent.ok) {
    return NextResponse.json({ error: consent.error }, { status: 400 })
  }

  const plan = body.plan?.trim()
  if (!plan || !isCheckoutPlanReady(plan)) {
    return NextResponse.json({ error: "That plan is not available yet" }, { status: 400 })
  }

  const successUrl = body.successUrl?.startsWith("http")
    ? body.successUrl
    : `${process.env.BETTER_AUTH_URL ?? new URL(req.url).origin}/account?upgraded=1`
  const cancelUrl = body.cancelUrl?.startsWith("http")
    ? body.cancelUrl
    : `${process.env.BETTER_AUTH_URL ?? new URL(req.url).origin}/pricing`

  const priceId = stripePriceIdForCheckoutPlan(plan)

  let consentLogId: string
  try {
    consentLogId = await logCheckoutConsent({
      req,
      userId: session.user.id,
      offerKey: plan,
      priceLabel: priceId || plan,
      ctx: consent.ctx,
      stripeSessionId: null,
    })
  } catch (logErr) {
    logger.error("checkout_consent_log_failed", {
      err: logErr instanceof Error ? logErr.message : String(logErr),
    })
    return NextResponse.json({ error: "Could not record checkout consent" }, { status: 502 })
  }

  try {
    const result = await auth.api.upgradeSubscription({
      body: {
        plan,
        annual: body.annual,
        successUrl,
        cancelUrl,
      },
      headers: req.headers,
    })

    const stripeSessionId = stripeSessionIdFromUpgradeResult(result)
    if (stripeSessionId) {
      try {
        await attachCheckoutConsentStripeSession(consentLogId, stripeSessionId)
      } catch (logErr) {
        logger.error("checkout_consent_session_attach_failed", {
          err: logErr instanceof Error ? logErr.message : String(logErr),
        })
        return NextResponse.json({ error: "Could not record checkout consent" }, { status: 502 })
      }
    }

    if (result && typeof result === "object" && "url" in result && typeof result.url === "string") {
      return NextResponse.json({ url: result.url })
    }
    return NextResponse.json(result ?? {})
  } catch (err) {
    logger.error("subscribe_checkout_failed", {
      err: err instanceof Error ? err.message : String(err),
    })
    return NextResponse.json({ error: "Could not start checkout" }, { status: 502 })
  }
}