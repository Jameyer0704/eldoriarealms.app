// Idempotently ensure a default Stripe Billing Portal configuration exists so
// authClient.subscription.cancel() (which redirects to the portal) works in
// live mode without manual dashboard setup.
import Stripe from "stripe"
import { loadEnvFile } from "./env-loader.mjs"

loadEnvFile()

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
const RETURN_URL = "https://v0-dungeons-and-dragons-game-silk.vercel.app/account"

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
