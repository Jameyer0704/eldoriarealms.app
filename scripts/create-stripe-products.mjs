// Idempotently create the four Eldoria subscription products + monthly prices.
// Usage: node scripts/create-stripe-products.mjs   (reads STRIPE_SECRET_KEY from
// the environment or .env.local). Prints STRIPE_PRICE_* env lines on success.
// Safe to re-run: existing prices are found via lookup_key and reused.

import Stripe from "stripe"
import { loadEnvFile } from "./env-loader.mjs"

loadEnvFile()

const key = process.env.STRIPE_SECRET_KEY
if (!key) {
  console.error("STRIPE_SECRET_KEY is not set")
  process.exit(1)
}

const stripe = new Stripe(key)

const TIERS = [
  { id: "basic", name: "Eldoria Adventurer (Basic)", amount: 900 },
  { id: "medium", name: "Eldoria Hero (Medium)", amount: 2000 },
  { id: "advanced", name: "Eldoria Legend (Advanced)", amount: 3000 },
  { id: "max", name: "Eldoria Demigod (Max)", amount: 10000 },
]

const out = []

for (const tier of TIERS) {
  const lookupKey = `eldoria_${tier.id}_monthly`

  const existing = await stripe.prices.list({ lookup_keys: [lookupKey], limit: 1 })
  let price = existing.data[0]

  if (!price) {
    const product = await stripe.products.create({
      name: tier.name,
      metadata: { app: "eldoria", tier: tier.id },
    })
    price = await stripe.prices.create({
      product: product.id,
      unit_amount: tier.amount,
      currency: "usd",
      recurring: { interval: "month" },
      lookup_key: lookupKey,
      metadata: { app: "eldoria", tier: tier.id },
    })
    console.log(`created ${tier.id}: product ${product.id}, price ${price.id}`)
  } else {
    console.log(`exists  ${tier.id}: price ${price.id}`)
  }

  out.push(`STRIPE_PRICE_${tier.id.toUpperCase()}=${price.id}`)
}

console.log("\nAdd to .env.local / Vercel env:\n" + out.join("\n"))
