import "server-only"
import { eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { billingEvents, subscription, user } from "@/lib/db/schema"
import { sendEmail, actionEmailHtml } from "@/lib/email"
import { logger } from "@/lib/logger"

/**
 * Processor-agnostic billing seam.
 *
 * Stripe's ToS restricts adult content (IMPROVEMENT_PLAN Phase 6 flags this as
 * an existential risk), so the app must be able to swap to an adult-friendly
 * processor (CCBill/Segpay/Verotel/Epoch) without rewriting game logic. All
 * processor-specific work funnels through this interface:
 *
 *  - the active subscription tier is read from the `subscription` table
 *    (populated by whichever processor's webhook), never from a Stripe SDK
 *    call, so quota/tier resolution is already processor-independent;
 *  - inbound webhooks are normalized to {id,type,...} and dispatched through
 *    handleBillingEvent below.
 *
 * To add a processor: implement BillingProcessor, point its webhook at a route
 * that normalizes events and calls handleBillingEvent.
 */
export interface BillingProcessor {
  readonly name: string
  /** Map a processor plan/price identifier to our internal tier id. */
  resolvePlanId(externalId: string): string | null
}

/** A processor webhook event, normalized across providers. */
export interface NormalizedBillingEvent {
  id: string
  type: string
  processor: string
  /** Internal user id (referenceId), when the event identifies one. */
  userId?: string
}

/**
 * Idempotency: record the event id, returning false if it was already seen.
 * Processors retry deliveries, so every handler must dedup first.
 */
export async function claimBillingEvent(event: NormalizedBillingEvent): Promise<boolean> {
  try {
    const inserted = await db
      .insert(billingEvents)
      .values({ id: event.id, type: event.type, processor: event.processor })
      .onConflictDoNothing()
      .returning({ id: billingEvents.id })
    return inserted.length > 0
  } catch (err) {
    logger.error("billing_event_claim_failed", { id: event.id, err: String(err) })
    // Fail closed: skip processing rather than risk double-applying.
    return false
  }
}

/**
 * Processor-agnostic dispatcher for the webhook events the Better Auth Stripe
 * plugin doesn't act on itself. Subscription create/update/cancel are handled
 * by the plugin; here we add dunning on payment failure.
 */
export async function handleBillingEvent(
  event: NormalizedBillingEvent,
  details: { customerEmail?: string | null } = {},
): Promise<void> {
  if (!(await claimBillingEvent(event))) {
    logger.info("billing_event_duplicate_skipped", { id: event.id, type: event.type })
    return
  }

  switch (event.type) {
    case "invoice.payment_failed":
      await sendDunningEmail(event, details.customerEmail)
      break
    default:
      // Other events are recorded for idempotency but need no extra action.
      break
  }
}

async function sendDunningEmail(
  event: NormalizedBillingEvent,
  customerEmail?: string | null,
): Promise<void> {
  let email = customerEmail ?? null
  if (!email && event.userId) {
    const [row] = await db.select({ email: user.email }).from(user).where(eq(user.id, event.userId))
    email = row?.email ?? null
  }
  if (!email) {
    logger.warn("dunning_no_email", { id: event.id })
    return
  }
  await sendEmail({
    to: email,
    subject: "Your Eldoria payment didn't go through",
    html: actionEmailHtml(
      "Payment failed",
      "We couldn't process your latest Eldoria subscription payment. Update your payment method to keep your adventures going — we'll retry automatically.",
      `${process.env.BETTER_AUTH_URL ?? ""}/account`,
      "Update payment method",
    ),
  })
  logger.info("dunning_email_sent", { id: event.id })
}

/** Map a status from any processor's subscription row to active/inactive. */
export function isActiveStatus(status: string): boolean {
  return status === "active" || status === "trialing"
}

/** The Stripe implementation of the processor seam. */
export const stripeProcessor: BillingProcessor = {
  name: "stripe",
  resolvePlanId(externalId: string): string | null {
    // Better Auth stores our internal plan id ("basic"/"medium"/…) in
    // subscription.plan, so the external id is already our tier id.
    return externalId || null
  },
}

/** Active subscription count by plan (admin/processor-agnostic reporting). */
export async function subscriptionCountsByPlan(): Promise<Record<string, number>> {
  const rows = await db.select({ plan: subscription.plan, status: subscription.status }).from(subscription)
  const counts: Record<string, number> = {}
  for (const r of rows) {
    if (isActiveStatus(r.status)) counts[r.plan] = (counts[r.plan] ?? 0) + 1
  }
  return counts
}
