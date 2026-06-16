import "server-only"
import { logger } from "@/lib/logger"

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
