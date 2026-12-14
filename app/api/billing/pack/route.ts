import { NextResponse } from "next/server"
import Stripe from "stripe"
import { eq } from "drizzle-orm"
import { getAuthSession } from "@/lib/auth"
import { getEffectiveTurnPack } from "@/lib/billing/plans"
import { turnPackPriceId } from "@/lib/billing/stripe-prices"
import { db } from "@/lib/db/index"
import { user } from "@/lib/db/schema"
import { rejectCrossOrigin } from "@/lib/security/origin"
import { logger } from "@/lib/logger"

export const dynamic = "force-dynamic"

function integrationLabel(flow: string): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz"
  let suffix = ""
  for (let i = 0; i < 8; i += 1) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return `eldoria_${flow}_${suffix}`
}

/**
 * One-time turn pack. Subscriptions go through Better Auth; this is a
 * Checkout Session in payment mode. Fulfillment happens in the webhook, not
 * on the success URL.
 */
export async function POST(req: Request) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin

  const session = await getAuthSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Sign in to buy a turn pack" }, { status: 401 })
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

  const origin = (process.env.BETTER_AUTH_URL || new URL(req.url).origin).replace(/\/$/, "")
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

  // Tag the session when this SDK's API version accepts the field. Older
  // versions reject unknown parameters, which would break checkout.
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
    const checkout = await stripe.checkout.sessions.create(params)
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
  // Stripe API 2026-03-25.dahlia and later. The installed SDK pins its version.
  const version = Stripe.API_VERSION ?? ""
  return version >= "2026-03-25"
}
