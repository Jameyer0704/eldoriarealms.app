// Prints the webhook events Eldoria needs, and can create a TEST endpoint when
// STRIPE_WEBHOOK_URL is set to a non-production URL. Refuses live keys and the
// production host. The production endpoint is created in the Dashboard so the
// signing secret is saved deliberately.
//
// Local testing uses `stripe listen --forward-to localhost:3000/api/auth/stripe/webhook`
// and puts that command's whsec_ value in STRIPE_WEBHOOK_SECRET.

import Stripe from "stripe"
import { loadEnvFile } from "./env-loader.mjs"
import { assertTestModeKey } from "./stripe-guard.mjs"

loadEnvFile()

const PRODUCTION_HOST = "v0-dungeons-and-dragons-game-silk.vercel.app"

export const WEBHOOK_EVENTS = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "checkout.session.async_payment_failed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "invoice.payment_failed",
  "invoice.paid",
  "charge.refunded",
  "charge.dispute.created",
  "charge.dispute.closed",
  "radar.early_fraud_warning.created",
]

const endpointPath = "/api/auth/stripe/webhook"

console.log("Webhook path:", endpointPath)
console.log("Events:")
for (const event of WEBHOOK_EVENTS) console.log("  " + event)

const url = process.env.STRIPE_WEBHOOK_URL
if (!url) {
  console.log(
    "\nNo STRIPE_WEBHOOK_URL set, so nothing was created. For local testing run:\n  stripe listen --forward-to localhost:3000/api/auth/stripe/webhook\nFor production, add the endpoint in the Dashboard (live mode) and save the signing secret to STRIPE_WEBHOOK_SECRET. Do not point a test endpoint at production.",
  )
  process.exit(0)
}

let parsed
try {
  parsed = new URL(url)
} catch {
  console.error("STRIPE_WEBHOOK_URL is not a URL")
  process.exit(1)
}

if (parsed.host === PRODUCTION_HOST) {
  console.error(
    "Refusing to create a webhook on the production host from this script. Use the Dashboard.",
  )
  process.exit(1)
}

assertTestModeKey(process.env.STRIPE_SECRET_KEY)
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)

const existing = await stripe.webhookEndpoints.list({ limit: 100 })
const found = existing.data.find((e) => e.url === url)

if (found) {
  console.log(
    `exists: ${found.id} (${found.status}) — signing secret is not retrievable; rotate in the Dashboard if lost`,
  )
} else {
  const endpoint = await stripe.webhookEndpoints.create({
    url,
    enabled_events: WEBHOOK_EVENTS,
    description: "Eldoria test subscriptions and turn packs",
  })
  console.log(`created: ${endpoint.id}`)
  console.log(`STRIPE_WEBHOOK_SECRET=${endpoint.secret}`)
}
