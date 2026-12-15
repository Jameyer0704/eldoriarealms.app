import "server-only"

import { and, eq, gte, lte } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { billingEvents, subscription, user } from "@/lib/db/schema"
import { sendEmail } from "@/lib/email"
import { annualRenewalNoticeEmail } from "@/lib/email/billing-notice-templates"
import { lifecycleOrigin } from "@/lib/email"
import { getPlan } from "@/lib/billing/plans"
import { isAnnualSubscriptionPlan, tierIdFromSubscriptionPlan } from "@/lib/billing/plan-ids"
import { logger } from "@/lib/logger"

const MS_PER_DAY = 86_400_000

export function renewalNoticeWindow(now: Date = new Date()): { start: Date; end: Date } {
  const start = new Date(now.getTime() + 30 * MS_PER_DAY)
  const end = new Date(now.getTime() + 45 * MS_PER_DAY)
  return { start, end }
}

export function annualRenewalNoticeEventId(stripeSubscriptionId: string, periodEnd: Date): string {
  return `annual_renewal_notice:${stripeSubscriptionId}:${periodEnd.getTime()}`
}

export async function sendDueAnnualRenewalNotices(now: Date = new Date()): Promise<{
  scanned: number
  sent: number
  skipped: number
}> {
  const { start, end } = renewalNoticeWindow(now)
  const rows = await db
    .select({
      plan: subscription.plan,
      periodEnd: subscription.periodEnd,
      stripeSubscriptionId: subscription.stripeSubscriptionId,
      email: user.email,
    })
    .from(subscription)
    .innerJoin(user, eq(user.id, subscription.referenceId))
    .where(
      and(
        eq(subscription.status, "active"),
        eq(subscription.cancelAtPeriodEnd, false),
        gte(subscription.periodEnd, start),
        lte(subscription.periodEnd, end),
      ),
    )

  const origin = lifecycleOrigin()
  let sent = 0
  let skipped = 0

  for (const row of rows) {
    if (!row.periodEnd || !row.stripeSubscriptionId || !row.email?.trim()) {
      skipped += 1
      continue
    }
    if (!isAnnualSubscriptionPlan(row.plan)) {
      skipped += 1
      continue
    }
    const tierId = tierIdFromSubscriptionPlan(row.plan)
    const planMeta = tierId ? getPlan(tierId) : undefined
    if (!planMeta) {
      skipped += 1
      continue
    }

    const eventId = annualRenewalNoticeEventId(row.stripeSubscriptionId, row.periodEnd)
    const mail = annualRenewalNoticeEmail({
      origin,
      planName: planMeta.name,
      priceUsd: planMeta.annualPriceUsd,
      renewalDate: row.periodEnd,
    })
    // Reserve the subscription and period before delivery so overlapping
    // runs cannot both send while waiting on the mailer.
    const [claim] = await db
      .insert(billingEvents)
      .values({ id: eventId, type: "annual_renewal_notice", processor: "eldoria" })
      .onConflictDoNothing()
      .returning({ id: billingEvents.id })
    if (!claim) {
      skipped += 1
      continue
    }
    let delivered = false
    try {
      delivered = await sendEmail({
        to: row.email.trim(),
        subject: mail.subject,
        html: mail.html,
      })
    } finally {
      if (!delivered) await db.delete(billingEvents).where(eq(billingEvents.id, eventId))
    }
    if (delivered) sent += 1
    else skipped += 1
  }

  if (sent > 0) {
    logger.info("annual_renewal_notices_sent", { sent, skipped, scanned: rows.length })
  }

  return { scanned: rows.length, sent, skipped }
}
