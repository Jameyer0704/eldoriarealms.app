// Idempotently create Eldoria's test-mode subscription prices and the one-time
// turn pack. Reads STRIPE_SECRET_KEY from the environment or .env.local.
// Refuses live keys. Amounts follow lib/billing/catalog.json unless PLAN_*_USD
// / TURN_PACK_USD overrides are set, so the Price matches the page.
//
// Safe to re-run: existing prices are found via lookup_key. If the amount on
// that price no longer matches, this script does not change it — create a new
// Price in the Dashboard and set the STRIPE_PRICE_* env var.

import Stripe from "stripe"
import { readFileSync } from "node:fs"
import { loadEnvFile } from "./env-loader.mjs"
import { assertTestModeKey } from "./stripe-guard.mjs"

loadEnvFile()

const key = process.env.STRIPE_SECRET_KEY
assertTestModeKey(key)

const catalog = JSON.parse(
  readFileSync(new URL("../lib/billing/catalog.json", import.meta.url), "utf8"),
)

function envNumber(name, fallback) {
  const raw = process.env[name]
  if (raw == null || raw.trim() === "") return fallback
  const n = Number(raw)
  return Number.isFinite(n) && n >= 0 ? n : fallback
}

const ENV_USD = {
  basic: "PLAN_BASIC_USD",
  medium: "PLAN_MEDIUM_USD",
  advanced: "PLAN_ADVANCED_USD",
  max: "PLAN_MAX_USD",
}

const stripe = new Stripe(key)

const items = [
  ...catalog.plans.flatMap((plan) => {
    const monthlyUsd = envNumber(ENV_USD[plan.id], plan.priceUsd)
    const tier = plan.id.toUpperCase()
    return [
      {
        id: `${plan.id}_monthly`,
        name: `Eldoria ${plan.name}`,
        env: `STRIPE_PRICE_${tier}`,
        lookupKey: `eldoria_${plan.id}_monthly`,
        amount: Math.round(monthlyUsd * 100),
        recurring: { interval: "month" },
      },
      {
        id: `${plan.id}_annual`,
        name: `Eldoria ${plan.name} (Annual)`,
        env: `STRIPE_PRICE_${tier}_ANNUAL`,
        lookupKey: `eldoria_${plan.id}_annual`,
        amount: Math.round(monthlyUsd * 10 * 100),
        recurring: { interval: "year" },
      },
    ]
  }),
  {
    id: "turn_pack",
    name: `Eldoria ${catalog.turnPack.name}`,
    env: "STRIPE_PRICE_TURN_PACK",
    lookupKey: "eldoria_turn_pack",
    amount: Math.round(envNumber("TURN_PACK_USD", catalog.turnPack.priceUsd) * 100),
    recurring: null,
  },
]

const out = []

for (const item of items) {
  const existing = await stripe.prices.list({ lookup_keys: [item.lookupKey], limit: 1 })
  let price = existing.data[0]

  if (price && price.unit_amount !== item.amount) {
    console.log(
      `mismatch ${item.id}: ${price.id} is ${price.unit_amount} cents, config wants ${item.amount}. Leaving it. Create a new Price and set ${item.env}.`,
    )
    out.push(`${item.env}=${price.id}`)
    continue
  }

  if (!price) {
    const product = await stripe.products.create({
      name: item.name,
      description: "AI dungeon-master turns for the Eldoria game. Does not include adult content.",
      metadata: { app: "eldoria", tier: item.id, adult_content: "false" },
    })
    price = await stripe.prices.create({
      product: product.id,
      unit_amount: item.amount,
      currency: "usd",
      ...(item.recurring ? { recurring: item.recurring } : {}),
      lookup_key: item.lookupKey,
      metadata: { app: "eldoria", tier: item.id, adult_content: "false" },
    })
    console.log(
      `created ${item.id}: product ${product.id}, price ${price.id} (${item.amount} cents)`,
    )
  } else {
    console.log(`exists  ${item.id}: price ${price.id}`)
  }

  out.push(`${item.env}=${price.id}`)
}

console.log(
  "\nAdd to .env.local (test) or Vercel env (live, after you create live Prices in the Dashboard):\n" +
    out.join("\n"),
)
