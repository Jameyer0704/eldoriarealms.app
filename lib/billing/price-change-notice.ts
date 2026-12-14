import "server-only"

import { sendEmail } from "@/lib/email"
import {
  priceChangeNoticeEmail,
  type PriceChangeNoticeInput,
} from "@/lib/email/billing-notice-templates"
import { logger } from "@/lib/logger"

/**
 * Sends the 30-day price-change notice (RC-EL-7b). Intentionally not wired to cron or webhooks —
 * invoke from future admin price-change tooling when a new price is scheduled.
 */
export async function sendPriceChangeNotice(input: PriceChangeNoticeInput): Promise<boolean> {
  const mail = priceChangeNoticeEmail(input)
  const ok = await sendEmail({ to: input.to, subject: mail.subject, html: mail.html })
  if (!ok) {
    logger.warn("price_change_notice_send_failed", { planName: input.planName })
  }
  return ok
}