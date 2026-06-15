// Idempotently create the production webhook endpoint for the Better Auth
// Stripe plugin. Prints the signing secret (whsec_...) on first creation —
// Stripe only reveals it once, so it is captured here and must be saved to
// STRIPE_WEBHOOK_SECRET in .env.local and Vercel.

import Stripe from "stripe"
import { loadEnvFile } from "./env-loader.mjs"

loadEnvFile()

const WEBHOOK_URL = "https://v0-dungeons-and-dragons-game-silk.vercel.app/api/auth/stripe/webhook"
const EVENTS = [
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  // Dunning: failed payments trigger an email (lib/billing/processor.ts).
  "invoice.payment_failed",
  "invoice.payment_succeeded",
]

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)

const existing = await stripe.webhookEndpoints.list({ limit: 100 })
const found = existing.data.find((e) => e.url === WEBHOOK_URL)

if (found) {
  console.log(`exists: ${found.id} (${found.status}) — signing secret not retrievable; rotate in dashboard if lost`)
} else {
  const endpoint = await stripe.webhookEndpoints.create({
    url: WEBHOOK_URL,
    enabled_events: EVENTS,
    description: "Eldoria subscriptions (Better Auth Stripe plugin)",
  })
  console.log(`created: ${endpoint.id}`)
  console.log(`STRIPE_WEBHOOK_SECRET=${endpoint.secret}`)
}
