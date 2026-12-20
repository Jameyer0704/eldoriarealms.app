import "server-only"
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { nextCookies } from "better-auth/next-js"
import { stripe } from "@better-auth/stripe"
import { db } from "@/lib/db/index"
import { getStripeClient } from "@/lib/billing/stripe-client"
import type Stripe from "stripe"
import * as schema from "@/lib/db/schema"
import { subscriptionPriceBindings } from "@/lib/billing/stripe-price-catalog"
import {
  resolveAppBaseUrl,
  stripeCheckoutConsentExtras,
  stripeSubmitMessage,
} from "@/lib/billing/checkout-consent"
import { sendEmail, actionEmailHtml } from "@/lib/email"
import { handleBillingEvent } from "@/lib/billing/processor"
import { headers } from "next/headers"
import { attributeNewUser } from "@/lib/affiliates/attribution"
import { logger } from "@/lib/logger"
import {
  buildBetterAuthSocialProviders,
  buildBetterAuthTrustedOrigins,
  shouldRunAffiliateAttributionForNewUser,
} from "@/lib/auth-providers"
import {
  clearSignupAgeAttestation,
  readSignupAgeAttestation,
  requireSignupAgeAttestationForCreate,
} from "@/lib/auth/signup-age-attestation"
import { eq } from "drizzle-orm"
import {
  configuredAppBaseUrl,
  rewriteAuthEmailActionUrl,
} from "@/lib/auth/auth-email-url"

// Stripe is optional at construction time so `next build` and CI (no secrets)
// can evaluate this module; the plugin is simply omitted without a key.
const stripeClient = getStripeClient()

// Fail fast: with Stripe configured but no webhook secret, signature checking
// would be silently disabled and forged webhooks could grant subscriptions.
if (stripeClient && !process.env.STRIPE_WEBHOOK_SECRET) {
  throw new Error(
    "STRIPE_WEBHOOK_SECRET must be set when STRIPE_SECRET_KEY is configured — refusing to start with webhook signature verification disabled.",
  )
}

const socialProviders = buildBetterAuthSocialProviders()
const trustedOrigins = buildBetterAuthTrustedOrigins()

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  ...(Object.keys(socialProviders).length > 0 ? { socialProviders } : {}),
  ...(trustedOrigins.length > 0 ? { trustedOrigins } : {}),
  account: {
    accountLinking: {
      enabled: true,
      // Existing password account must already have a verified email.
      // Google and Apple are trusted to have verified the provider email.
      trustedProviders: ["google", "apple"],
      requireLocalEmailVerified: true,
    },
  },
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
  databaseHooks: {
    user: {
      create: {
        before: async (userData) => {
          const email = userData.email.trim().toLowerCase()
          await requireSignupAgeAttestationForCreate(email)
          return { data: { ...userData, email } }
        },
        after: async (created) => {
          try {
            const dob = await readSignupAgeAttestation()
            if (dob) {
              await db
                .update(schema.user)
                .set({ dateOfBirth: dob, updatedAt: new Date() })
                .where(eq(schema.user.id, created.id))
              await clearSignupAgeAttestation()
            }
          } catch (err) {
            logger.error("signup_age_persist_failed", { err: String(err) })
          }
          try {
            if (shouldRunAffiliateAttributionForNewUser(created.email)) {
              const headerList = await headers()
              const forwarded = headerList.get("x-forwarded-for")
              const ip = forwarded?.split(",")[0]?.trim() || headerList.get("x-real-ip") || ""
              await attributeNewUser({
                userId: created.id,
                email: created.email,
                ip,
                userAgent: headerList.get("user-agent") ?? "",
                now: new Date(),
              })
            }
          } catch (err) {
            logger.error("affiliate_attribution_failed", { err: String(err) })
          }
          try {
            const { rememberPlayerInvite } = await import("@/lib/growth/player-referral")
            await rememberPlayerInvite({ userId: created.id, email: created.email })
          } catch (err) {
            logger.error("player_invite_remember_failed", { err: String(err) })
          }
          try {
            const { sendLifecycleEmail } = await import("@/lib/email")
            await sendLifecycleEmail("welcome", created.email)
          } catch (err) {
            logger.error("lifecycle_welcome_failed", { err: String(err) })
          }
        },
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    sendResetPassword: async ({ user, url }) => {
      const link = rewriteAuthEmailActionUrl(url)
      await sendEmail({
        to: user.email,
        subject: "Reset your Eldoria password",
        html: actionEmailHtml(
          "Reset your password",
          "A password reset was requested for your Eldoria account. The link expires in 1 hour.",
          link,
          "Choose a new password",
        ),
      })
    },
  },
  emailVerification: {
    // No-op until RESEND_API_KEY is set (lib/email.ts) — signups still work.
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      const link = rewriteAuthEmailActionUrl(url)
      await sendEmail({
        to: user.email,
        subject: "Verify your Eldoria email",
        html: actionEmailHtml(
          "Welcome to Eldoria",
          "Confirm your email address to secure your account and unlock subscriptions.",
          link,
          "Verify email",
        ),
      })
    },
  },
  user: {
    changeEmail: {
      enabled: true,
      sendChangeEmailVerification: async ({
        user,
        newEmail,
        url,
      }: {
        user: { email: string }
        newEmail: string
        url: string
      }) => {
        const link = rewriteAuthEmailActionUrl(url)
        await sendEmail({
          to: user.email,
          subject: "Confirm your new Eldoria email",
          html: actionEmailHtml(
            "Confirm email change",
            `Approve changing your account email to ${newEmail}.`,
            link,
            "Approve change",
          ),
        })
      },
    },
    deleteUser: {
      // GDPR-style erasure: FKs from migration 013 cascade games/players/
      // inventory; ai_audit_log rows are detached (SET NULL), not deleted.
      enabled: true,
    },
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
              // Only plans with a Price id for THIS key. A missing id used to
              // fall back to a live-mode price, which test mode rejects.
              plans: subscriptionPriceBindings(),
              getCheckoutSessionParams: (_data, req) => {
                const base =
                  req != null ? resolveAppBaseUrl(req) : configuredAppBaseUrl()
                return {
                  params: stripeCheckoutConsentExtras(base, {
                    subscription: true,
                    submitMessage: stripeSubmitMessage({
                      amountLabel: "See checkout",
                      interval: "month",
                    }),
                  }),
                }
              },
            },
            // Subscription create/update/cancel are synced by the plugin.
            // Throwing here lets Stripe retry when our side (packs, dunning)
            // fails. Swallowing the error would ack the webhook and drop it.
            onEvent: async (event: Stripe.Event) => {
              const obj = event.data?.object as unknown as Record<string, unknown> | undefined
              const customerEmail = obj?.customer_email
              await handleBillingEvent(
                { id: event.id, type: event.type, processor: "stripe" },
                {
                  customerEmail: typeof customerEmail === "string" ? customerEmail : null,
                  object: obj,
                },
              )
            },
          }),
        ]
      : []),
    // Must be last: applies Set-Cookie from server actions in Next.js.
    nextCookies(),
  ],
})

export type AuthSession = typeof auth.$Infer.Session
