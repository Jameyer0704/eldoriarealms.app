import "server-only"
import { siteOriginFromEnv } from "@/lib/seo/default-origin"
import { logger } from "@/lib/logger"

export type SubscriptionPurchaseEmailDetails = {
  planName: string
  priceLabel: string
  interval: "month" | "year"
}

/**
 * Transactional email via Resend (env-gated). Without RESEND_API_KEY the
 * send is a logged no-op so auth flows keep working in dev/preview; set the
 * key (and optionally EMAIL_FROM) in Vercel to activate verification and
 * password-reset emails.
 */
export async function sendEmail(opts: {
  to: string
  subject: string
  html: string
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY
  const from = process.env.EMAIL_FROM ?? "Eldoria <onboarding@resend.dev>"

  // Internal username-style accounts (@users.eldoria.app) and anonymous guests
  // have no real mailbox.
  if (/@(users\.eldoria\.app|anonymous\.eldoria)$/i.test(opts.to)) {
    logger.info("email_skipped_internal_address", { subject: opts.subject })
    return false
  }

  if (!key) {
    logger.warn("email_not_configured", { subject: opts.subject })
    return false
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: opts.to, subject: opts.subject, html: opts.html }),
    })
    if (!res.ok) {
      logger.error("email_send_failed", { status: res.status, subject: opts.subject })
      return false
    }
    return true
  } catch (err) {
    logger.error("email_send_error", { err: String(err) })
    return false
  }
}

export function actionEmailHtml(title: string, body: string, url: string, cta: string): string {
  return `<div style="font-family:Georgia,serif;max-width:480px;margin:0 auto;padding:24px;background:#1a1612;color:#e8dcc8;border:1px solid #4a3c28;border-radius:8px">
  <h1 style="font-size:20px;color:#d4af37;margin:0 0 12px">${title}</h1>
  <p style="line-height:1.6">${body}</p>
  <p style="text-align:center;margin:24px 0">
    <a href="${url}" style="background:#8b3a1f;color:#f5ead6;text-decoration:none;padding:12px 28px;border-radius:6px;display:inline-block">${cta}</a>
  </p>
  <p style="font-size:12px;color:#9a8a70">If you didn't request this, you can safely ignore this email.</p>
</div>`
}

function lifecycleFooter(origin: string): string {
  const base = origin.replace(/\/$/, "")
  return `<p style="font-size:12px;color:#9a8a70;margin-top:24px;line-height:1.5">
  <a href="${base}/privacy" style="color:#9a8a70">Privacy</a> ·
  <a href="${base}/terms" style="color:#9a8a70">Terms</a> ·
  <a href="${base}/account" style="color:#9a8a70">Account</a><br/>
  To stop account email, delete your account on the Account page.
</p>`
}

function lifecycleShell(title: string, body: string, url: string, cta: string, origin: string): string {
  return `<div style="font-family:Georgia,serif;max-width:480px;margin:0 auto;padding:24px;background:#1a1612;color:#e8dcc8;border:1px solid #4a3c28;border-radius:8px">
  <h1 style="font-size:20px;color:#d4af37;margin:0 0 12px">${title}</h1>
  <p style="line-height:1.6">${body}</p>
  <p style="text-align:center;margin:24px 0">
    <a href="${url}" style="background:#8b3a1f;color:#f5ead6;text-decoration:none;padding:12px 28px;border-radius:6px;display:inline-block">${cta}</a>
  </p>
  ${lifecycleFooter(origin)}
</div>`
}

export type LifecycleKind =
  | "welcome"
  | "activation"
  | "receipt"
  | "subscription_purchase"
  | "winback"

export function lifecycleEmailHtml(
  kind: LifecycleKind,
  origin: string,
  details?: { subscriptionPurchase?: SubscriptionPurchaseEmailDetails },
): { subject: string; html: string } {
  const base = origin.replace(/\/$/, "")
  switch (kind) {
    case "welcome":
      return {
        subject: "Your Eldoria story is ready",
        html: lifecycleShell(
          "Your Eldoria story is ready",
          "Your account is ready. Twelve turns a day are free. The tale starts in Rivervale.",
          `${base}/`,
          "Play free",
          base,
        ),
      }
    case "activation":
      return {
        subject: "Your adventure is still waiting in Rivervale",
        html: lifecycleShell(
          "Your adventure is still waiting in Rivervale",
          "You started an Eldoria account and the first chapter is still open. Twelve turns a day are free.",
          `${base}/`,
          "Return to Eldoria",
          base,
        ),
      }
    case "receipt":
      return {
        subject: "Your Eldoria purchase",
        html: lifecycleShell(
          "Your Eldoria purchase",
          "Your payment went through. Your turns are ready whenever you are.",
          `${base}/account`,
          "View account",
          base,
        ),
      }
    case "subscription_purchase": {
      const refunds = `${base}/refunds`
      const sub = details?.subscriptionPurchase
      const planLine = sub
        ? `Plan: ${sub.planName}. Price: ${sub.priceLabel} per ${sub.interval}. `
        : ""
      return {
        subject: "Your Eldoria subscription",
        html: lifecycleShell(
          "Your Eldoria subscription",
          `${planLine}Your subscription is active. It renews automatically at the price and interval shown at checkout until you cancel. Cancel any time on your Account page. Terms of Service: ${base}/terms. All sales are final except where the law requires a refund — see our Refund Policy (${refunds}). Questions? Email support@validatedhire.com.`,
          `${base}/account`,
          "Manage account",
          base,
        ),
      }
    }
    case "winback":
      return {
        subject: "Rivervale still has your name",
        html: lifecycleShell(
          "Rivervale still has your name",
          "Your Eldoria story is saved. Come back and take the next turn.",
          `${base}/`,
          "Play free",
          base,
        ),
      }
  }
}

export function lifecycleOrigin(): string {
  return siteOriginFromEnv()
}

export async function sendLifecycleEmail(
  kind: LifecycleKind,
  to: string,
  details?: { subscriptionPurchase?: SubscriptionPurchaseEmailDetails },
): Promise<boolean> {
  const mail = lifecycleEmailHtml(kind, lifecycleOrigin(), details)
  return sendEmail({ to, subject: mail.subject, html: mail.html })
}
