import "server-only"
import { and, eq, sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { billingEvents, packPurchases, subscription, user } from "@/lib/db/schema"
import {
  sendEmail,
  actionEmailHtml,
  sendLifecycleEmail,
  type SubscriptionPurchaseEmailDetails,
} from "@/lib/email"
import { getPlan } from "@/lib/billing/plans"
import { tierIdFromSubscriptionPlan } from "@/lib/billing/plan-ids"
import { logger } from "@/lib/logger"
import {
  keepsakeGrantFromCheckout,
  paymentIntentFromStripeObject,
  turnPackGrantFromCheckout,
  type CheckoutSnapshot,
} from "@/lib/billing/pack"
import { applyCosmeticsGrantToUser } from "@/lib/billing/apply-cosmetics-grant"
import { isKeepsakeTurnMarker, keepsakeProductsForMarker } from "@/lib/billing/cosmetics"
import { recordRevenueLedgerEntries } from "@/lib/billing/revenue-ledger"
import { tierIdFromStripePriceId } from "@/lib/billing/stripe-price-catalog"
import { flagNonUsCheckoutBillingCountry } from "@/lib/billing/checkout-billing-country"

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
 * Idempotency: record the event id. A database error throws so the webhook
 * can return non-200 and Stripe will retry. A duplicate returns "duplicate".
 */
export async function claimBillingEvent(
  event: NormalizedBillingEvent,
): Promise<"new" | "duplicate"> {
  try {
    const inserted = await db
      .insert(billingEvents)
      .values({ id: event.id, type: event.type, processor: event.processor })
      .onConflictDoNothing()
      .returning({ id: billingEvents.id })
    return inserted.length > 0 ? "new" : "duplicate"
  } catch (err) {
    logger.error("billing_event_claim_failed", { id: event.id, err: String(err) })
    throw err
  }
}

/**
 * Processor-agnostic dispatcher for webhook events the Better Auth Stripe
 * plugin doesn't fully act on. Subscription create/update/cancel are synced
 * by the plugin. Here we add dunning, one-time turn packs, refunds, and
 * dispute logging.
 */
export async function handleBillingEvent(
  event: NormalizedBillingEvent,
  details: { customerEmail?: string | null; object?: Record<string, unknown> } = {},
): Promise<void> {
  const claim = await claimBillingEvent(event)
  if (claim === "duplicate") {
    logger.info("billing_event_duplicate_skipped", { id: event.id, type: event.type })
    return
  }

  try {
    await dispatchBillingEvent(event, details)
  } catch (err) {
    // Release the claim so Stripe's retry is not treated as a duplicate.
    try {
      await db.delete(billingEvents).where(eq(billingEvents.id, event.id))
    } catch (releaseErr) {
      logger.error("billing_event_release_failed", { id: event.id, err: String(releaseErr) })
    }
    throw err
  }
}

async function dispatchBillingEvent(
  event: NormalizedBillingEvent,
  details: { customerEmail?: string | null; object?: Record<string, unknown> },
): Promise<void> {
  switch (event.type) {
    case "invoice.payment_failed":
      await sendDunningEmail(event, details.customerEmail)
      break
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await grantTurnPackFromCheckout(details.object)
      await grantKeepsakeFromCheckout(details.object)
      await flagNonUsCheckoutBillingCountry(details.object)
      await sendSubscriptionPurchaseConfirmation(details.object)
      break
    case "invoice.paid":
      await onInvoicePaid(details.object)
      break
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await onSubscriptionChanged(event, details.object)
      break
    case "charge.refunded":
    case "charge.dispute.created":
      await clawbackTurnPack(event, details.object)
      break
    case "radar.early_fraud_warning.created":
      logger.error("stripe_early_fraud_warning", { id: event.id })
      break
    default:
      break
  }

  await recordRevenueLedgerEntries(
    { id: event.id, type: event.type },
    details.object,
  )
}

function subscriptionPurchaseEmailDetails(
  object: Record<string, unknown>,
): SubscriptionPurchaseEmailDetails | undefined {
  const metadata =
    object.metadata && typeof object.metadata === "object"
      ? (object.metadata as Record<string, unknown>)
      : null
  const checkoutPlan =
    typeof metadata?.checkoutPlan === "string" ? metadata.checkoutPlan.trim() : ""
  const tierId = checkoutPlan ? tierIdFromSubscriptionPlan(checkoutPlan) : null
  const planMeta = tierId ? getPlan(tierId) : null
  const annual = checkoutPlan.endsWith("_annual")
  const interval: "month" | "year" = annual ? "year" : "month"
  const priceUsd =
    planMeta != null
      ? annual
        ? planMeta.annualPriceUsd
        : planMeta.priceUsd
      : typeof object.amount_total === "number"
        ? object.amount_total / 100
        : null
  if (priceUsd == null) return undefined
  const digits = Number.isInteger(priceUsd) ? 0 : 2
  const priceLabel = `$${priceUsd.toFixed(digits)}`
  const planName = planMeta?.name ?? (checkoutPlan || "Eldoria plan")
  return { planName, priceLabel, interval }
}

async function sendSubscriptionPurchaseConfirmation(
  object: Record<string, unknown> | undefined,
): Promise<void> {
  if (!object || object.mode !== "subscription") return
  // Delayed payment methods can complete checkout before payment settles.
  if (object.payment_status !== "paid" && object.payment_status !== "no_payment_required") return
  const details = object.customer_details
  const fromDetails =
    details &&
    typeof details === "object" &&
    typeof (details as { email?: unknown }).email === "string"
      ? ((details as { email: string }).email.trim() || null)
      : null
  const customerEmail =
    fromDetails ??
    (typeof object.customer_email === "string" && object.customer_email.trim()
      ? object.customer_email.trim()
      : null)
  if (!customerEmail) return
  const subscriptionPurchase = subscriptionPurchaseEmailDetails(object)
  try {
    await sendLifecycleEmail("subscription_purchase", customerEmail, {
      subscriptionPurchase,
    })
  } catch (err) {
    logger.error("lifecycle_subscription_purchase_failed", { err: String(err) })
  }
}

async function onInvoicePaid(object: Record<string, unknown> | undefined): Promise<void> {
  if (!object) return
  const billingReason = object.billing_reason
  const interval =
    object.lines &&
    typeof object.lines === "object" &&
    Array.isArray((object.lines as { data?: unknown[] }).data)
      ? ((object.lines as { data: Array<{ price?: { recurring?: { interval?: string } } }> })
          .data[0]?.price?.recurring?.interval ?? "month")
      : "month"
  logger.info("stripe_invoice_paid", {
    reason: billingReason,
    interval,
    subscription: object.subscription ?? null,
  })
  // Annual plans still open calendar-month quota windows in checkAiQuota (syncMonthlyQuotaAccess).
  // Do not grant a year's worth of turns here.

  const customerEmail =
    typeof object.customer_email === "string" && object.customer_email.trim()
      ? object.customer_email.trim()
      : null
  if (customerEmail) {
    try {
      await sendLifecycleEmail("receipt", customerEmail)
    } catch (err) {
      logger.error("lifecycle_receipt_failed", { err: String(err) })
    }
  }
}

async function onSubscriptionChanged(
  event: NormalizedBillingEvent,
  object: Record<string, unknown> | undefined,
): Promise<void> {
  if (!object) return
  const status = typeof object.status === "string" ? object.status : "unknown"
  const plan =
    object.items &&
    typeof object.items === "object" &&
    Array.isArray((object.items as { data?: unknown[] }).data)
      ? ((object.items as { data: Array<{ price?: { id?: string } }> }).data[0]?.price?.id ?? null)
      : null
  logger.info("stripe_subscription_changed", {
    id: event.id,
    type: event.type,
    status,
    priceId: plan,
  })
}

// Legacy checkouts can have only one identifier. When both are present,
// leave contradictory paid orders retryable instead of choosing an owner.
function checkPurchaseOwner(checkout: CheckoutSnapshot, userId: string) {
  if (checkout.client_reference_id && checkout.client_reference_id !== userId) {
    throw new Error("Conflicting checkout ownership")
  }
}

async function grantKeepsakeFromCheckout(
  object: Record<string, unknown> | undefined,
): Promise<void> {
  if (!object) return
  const checkout = object as CheckoutSnapshot
  const grant = keepsakeGrantFromCheckout(checkout)
  if (!grant) return
  checkPurchaseOwner(checkout, grant.userId)

  const products = keepsakeProductsForMarker(grant.markerTurns)
  if (products.length === 0) {
    logger.warn("keepsake_unknown_marker", { marker: grant.markerTurns, product: grant.product })
    return
  }

  await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(packPurchases)
      .values({
        userId: grant.userId,
        stripeCheckoutSessionId: grant.checkoutSessionId,
        stripePaymentIntentId: grant.paymentIntentId,
        turns: grant.markerTurns,
      })
      .onConflictDoNothing()
      .returning({ id: packPurchases.id })
    if (inserted.length === 0) {
      logger.info("keepsake_already_granted", { session: grant.checkoutSessionId })
      return
    }
    await applyCosmeticsGrantToUser(grant.userId, products, tx)
    logger.info("keepsake_granted", { userId: grant.userId, products })
  })
}

async function grantTurnPackFromCheckout(
  object: Record<string, unknown> | undefined,
): Promise<void> {
  if (!object) return
  const checkout = object as CheckoutSnapshot
  const grant = turnPackGrantFromCheckout(checkout)
  if (!grant) return
  checkPurchaseOwner(checkout, grant.userId)
  if (!grant.paymentIntentId) {
    logger.warn("turn_pack_missing_payment_intent", { session: grant.checkoutSessionId })
  }

  const granted = await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(packPurchases)
      .values({
        userId: grant.userId,
        stripeCheckoutSessionId: grant.checkoutSessionId,
        stripePaymentIntentId: grant.paymentIntentId,
        turns: grant.turns,
      })
      .onConflictDoNothing()
      .returning({ id: packPurchases.id })
    if (inserted.length === 0) {
      logger.info("turn_pack_already_granted", { session: grant.checkoutSessionId })
      return false
    }
    await tx
      .update(user)
      .set({ turnCredits: sql`${user.turnCredits} + ${grant.turns}` })
      .where(eq(user.id, grant.userId))
    logger.info("turn_pack_granted", { userId: grant.userId, turns: grant.turns })
    return true
  })

  if (!granted) return

  const detailsEmail =
    object.customer_details &&
    typeof object.customer_details === "object" &&
    typeof (object.customer_details as { email?: unknown }).email === "string"
      ? (object.customer_details as { email: string }).email.trim()
      : ""
  const customerEmail =
    typeof object.customer_email === "string" && object.customer_email.trim()
      ? object.customer_email.trim()
      : detailsEmail || null

  if (!customerEmail) {
    logger.warn("lifecycle_email_skipped", { reason: "pack_checkout_no_email" })
    return
  }
  try {
    await sendLifecycleEmail("receipt", customerEmail)
  } catch (err) {
    logger.error("lifecycle_receipt_failed", { err: String(err) })
  }
}

async function clawbackTurnPack(
  event: NormalizedBillingEvent,
  object: Record<string, unknown> | undefined,
): Promise<void> {
  const paymentIntentId = paymentIntentFromStripeObject(object)
  if (!paymentIntentId) {
    logger.error("billing_risk_event_unmatched", { id: event.id, type: event.type })
    return
  }

  await db.transaction(async (tx) => {
    const [purchase] = await tx
      .select()
      .from(packPurchases)
      .where(
        and(
          eq(packPurchases.stripePaymentIntentId, paymentIntentId),
          eq(packPurchases.refunded, false),
        ),
      )
    if (!purchase) {
      logger.error("billing_risk_event", {
        id: event.id,
        type: event.type,
        paymentIntentId,
        pack: false,
      })
      return
    }
    if (!isKeepsakeTurnMarker(purchase.turns)) {
      await tx
        .update(user)
        .set({ turnCredits: sql`greatest(${user.turnCredits} - ${purchase.turns}, 0)` })
        .where(eq(user.id, purchase.userId))
    }
    await tx.update(packPurchases).set({ refunded: true }).where(eq(packPurchases.id, purchase.id))
    logger.error("turn_pack_clawed_back", {
      id: event.id,
      type: event.type,
      userId: purchase.userId,
      turns: purchase.turns,
      keepsake: isKeepsakeTurnMarker(purchase.turns),
    })
  })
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
    const fromPrice = tierIdFromStripePriceId(externalId)
    if (fromPrice) return fromPrice
    return externalId || null
  },
}

/** Active subscription count by plan (admin/processor-agnostic reporting). */
export async function subscriptionCountsByPlan(): Promise<Record<string, number>> {
  const rows = await db
    .select({ plan: subscription.plan, status: subscription.status })
    .from(subscription)
  const counts: Record<string, number> = {}
  for (const r of rows) {
    if (isActiveStatus(r.status)) counts[r.plan] = (counts[r.plan] ?? 0) + 1
  }
  return counts
}
