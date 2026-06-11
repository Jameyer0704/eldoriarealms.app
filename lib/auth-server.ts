import "server-only"
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { nextCookies } from "better-auth/next-js"
import { stripe } from "@better-auth/stripe"
import Stripe from "stripe"
import { db } from "@/lib/db/index"
import * as schema from "@/lib/db/schema"
import { PLANS } from "@/lib/billing/plans"

// Stripe is optional at construction time so `next build` and CI (no secrets)
// can evaluate this module; the plugin is simply omitted without a key.
const stripeSecretKey = process.env.STRIPE_SECRET_KEY
const stripeClient = stripeSecretKey ? new Stripe(stripeSecretKey) : null

// Fail fast: with Stripe configured but no webhook secret, signature checking
// would be silently disabled and forged webhooks could grant subscriptions.
if (stripeClient && !process.env.STRIPE_WEBHOOK_SECRET) {
  throw new Error(
    "STRIPE_WEBHOOK_SECRET must be set when STRIPE_SECRET_KEY is configured — refusing to start with webhook signature verification disabled.",
  )
}

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
      subscription: schema.subscription,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  plugins: [
    ...(stripeClient
      ? [
          stripe({
            stripeClient,
            stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET!,
            createCustomerOnSignUp: true,
            subscription: {
              enabled: true,
              plans: PLANS.map((p) => ({ name: p.id, priceId: p.priceId })),
            },
          }),
        ]
      : []),
    // Must be last: applies Set-Cookie from server actions in Next.js.
    nextCookies(),
  ],
})

export type AuthSession = typeof auth.$Infer.Session
