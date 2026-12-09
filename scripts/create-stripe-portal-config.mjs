// Ensures a test-mode Billing Portal configuration so cancellation redirects
// work. Refuses live keys. Return URL follows BETTER_AUTH_URL (local by default).
// Cancellation is at period end: the player keeps access until the time they
// already paid for, which is what the refund policy says. The plan reverts to
// free when Stripe later sends customer.subscription.deleted.

import Stripe from "stripe"
import { loadEnvFile } from "./env-loader.mjs"
import { assertTestModeKey } from "./stripe-guard.mjs"

loadEnvFile()
assertTestModeKey(process.env.STRIPE_SECRET_KEY)

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
const origin = (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/$/, "")
const RETURN_URL = `${origin}/account`

const existing = await stripe.billingPortal.configurations.list({ limit: 10 })
const active = existing.data.find((c) => c.active && c.is_default)

if (active) {
  console.log(`default portal configuration exists: ${active.id}`)
} else {
  const cfg = await stripe.billingPortal.configurations.create({
    business_profile: {
      headline: "Eldoria — manage your subscription",
    },
    default_return_url: RETURN_URL,
    features: {
      customer_update: { enabled: true, allowed_updates: ["email"] },
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: { enabled: true, mode: "at_period_end" },
    },
  })
  console.log(`created portal configuration: ${cfg.id}`)
}
