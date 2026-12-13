import "server-only"
import { and, eq, gte, lt, sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { billingRevenueLedger, subscription, user } from "@/lib/db/schema"
import { logger } from "@/lib/logger"
import { utcMonthRange } from "@/lib/billing/ai-cost-query"
import { draftsFromStripeEvent, sumBalanceTransactionFees } from "@/lib/billing/revenue-ledger-math"
import { getStripeClient } from "@/lib/billing/stripe-client"
import { postgresErrorCode } from "@/lib/security/postgres-error"

const REVENUE_EVENT_TYPES = new Set([
  "invoice.paid",
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "charge.refunded",
  "charge.dispute.created",
  "charge.dispute.closed",
])

export interface UserMonthlyRevenueSummary {
  yearMonth: string
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
  currency: "usd"
}

async function priorRefundedCents(chargeId: string): Promise<number> {
  const [row] = await db
    .select({
      total: sql<number>`coalesce(sum(${billingRevenueLedger.grossCents}), 0)::int`,
    })
    .from(billingRevenueLedger)
    .where(
      and(
        eq(billingRevenueLedger.stripeObjectId, chargeId),
        eq(billingRevenueLedger.eventType, "refund"),
      ),
    )
  return row?.total ?? 0
}

async function resolveBalanceFeeCents(
  eventType: string,
  object: Record<string, unknown>,
): Promise<number | null> {
  if (
    eventType !== "invoice.paid" &&
    eventType !== "checkout.session.completed" &&
    eventType !== "checkout.session.async_payment_succeeded" &&
    eventType !== "charge.dispute.created"
  ) {
    return null
  }
  const stripe = getStripeClient()
  if (!stripe) return null
  try {
    if (eventType === "charge.dispute.created") {
      const inline = sumBalanceTransactionFees(object.balance_transactions)
      if (inline != null) return inline
      const disputeId = typeof object.id === "string" ? object.id : null
      if (!disputeId) return null
      const dispute = await stripe.disputes.retrieve(disputeId, {
        expand: ["balance_transactions"],
      })
      return sumBalanceTransactionFees(dispute.balance_transactions)
    }

    let chargeId: string | null = null
    if (eventType === "invoice.paid") {
      chargeId = stripeObjectId(object.charge)
    } else if (
      eventType === "checkout.session.completed" ||
      eventType === "checkout.session.async_payment_succeeded"
    ) {
      const pi = stripeObjectId(object.payment_intent)
      if (pi) {
        const intent = await stripe.paymentIntents.retrieve(pi)
        chargeId = stripeObjectId(intent.latest_charge)
      }
    }
    if (!chargeId) return null
    const charge = await stripe.charges.retrieve(chargeId, {
      expand: ["balance_transaction"],
    })
    const bt = charge.balance_transaction
    if (bt && typeof bt === "object" && typeof bt.fee === "number") {
      return bt.fee
    }
    return null
  } catch (err) {
    logger.warn("stripe_balance_fee_lookup_failed", { eventType, err: String(err) })
    return null
  }
}

function stripeObjectId(value: unknown): string | null {
  if (typeof value === "string" && value.length > 0) return value
  if (value && typeof value === "object" && "id" in value) {
    const id = (value as { id?: unknown }).id
    if (typeof id === "string" && id.length > 0) return id
  }
  return null
}

function stripeSubscriptionIdFromObject(object: Record<string, unknown> | undefined): string | null {
  if (!object) return null
  const sub = object.subscription
  if (typeof sub === "string" && sub.length > 0) return sub
  if (sub && typeof sub === "object" && "id" in sub) {
    const id = (sub as { id?: unknown }).id
    if (typeof id === "string" && id.length > 0) return id
  }
  return null
}

async function resolveUserIdForDraft(
  draft: { userIdHint: string | null; stripeCustomerId: string | null },
  eventType: string,
  object: Record<string, unknown> | undefined,
): Promise<string | null> {
  if (draft.userIdHint) return draft.userIdHint
  if (eventType === "invoice.paid") {
    const stripeSubId = stripeSubscriptionIdFromObject(object)
    if (stripeSubId) {
      const [sub] = await db
        .select({ referenceId: subscription.referenceId })
        .from(subscription)
        .where(eq(subscription.stripeSubscriptionId, stripeSubId))
        .limit(1)
      if (sub?.referenceId) return sub.referenceId
    }
  }
  return resolveUserIdFromCustomer(draft.stripeCustomerId)
}

async function resolveUserIdFromCustomer(stripeCustomerId: string | null): Promise<string | null> {
  if (!stripeCustomerId) return null
  const [row] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.stripeCustomerId, stripeCustomerId))
    .limit(1)
  if (row?.id) return row.id
  const [sub] = await db
    .select({ referenceId: subscription.referenceId })
    .from(subscription)
    .where(eq(subscription.stripeCustomerId, stripeCustomerId))
    .limit(1)
  return sub?.referenceId ?? null
}

export async function recordRevenueLedgerEntries(
  event: { id: string; type: string },
  object: Record<string, unknown> | undefined,
): Promise<void> {
  if (!REVENUE_EVENT_TYPES.has(event.type)) return
  if (!object) return

  try {
    await insertRevenueDrafts(event, object)
  } catch (err) {
    // Deploy can land before migration 021. Do not fail the webhook (that
    // releases the billing_events claim and retries pack grants / dunning).
    if (postgresErrorCode(err) === "42P01") {
      logger.warn("revenue_ledger_table_missing", { eventId: event.id, type: event.type })
      return
    }
    throw err
  }
}

async function insertRevenueDrafts(
  event: { id: string; type: string },
  object: Record<string, unknown>,
): Promise<void> {
  const prior =
    event.type === "charge.refunded" && typeof object.id === "string"
      ? await priorRefundedCents(object.id)
      : 0

  const balanceFee = await resolveBalanceFeeCents(event.type, object)

  const drafts = draftsFromStripeEvent({
    eventId: event.id,
    eventType: event.type,
    object,
    priorRefundedCents: prior,
    balanceTransactionFeeCents: balanceFee,
  })

  for (const draft of drafts) {
    if (draft.currency !== "usd") {
      logger.info("stripe_revenue_non_usd", { eventId: event.id, currency: draft.currency })
      continue
    }

    const userId = await resolveUserIdForDraft(draft, event.type, object)
    if (!userId) {
      logger.info("stripe_revenue_user_unresolved", { eventId: event.id, objectId: draft.stripeObjectId })
    }

    const inserted = await db
      .insert(billingRevenueLedger)
      .values({
        stripeEventId: draft.stripeEventId,
        stripeObjectId: draft.stripeObjectId,
        userId,
        eventType: draft.eventType,
        grossCents: draft.grossCents,
        taxCents: draft.taxCents,
        stripeFeeCents: draft.stripeFeeCents,
        netCents: draft.netCents,
        currency: draft.currency,
        stripeInvoiceId: draft.stripeInvoiceId,
        stripePaymentIntentId: draft.stripePaymentIntentId,
        feeEstimated: draft.feeEstimated,
        occurredAt: draft.occurredAt,
      })
      .onConflictDoNothing()
      .returning({ id: billingRevenueLedger.id })

    if (inserted.length === 0) {
      /* duplicate stripe_event_id */
    }
  }
}

export async function getUserMonthlyRevenueSummary(
  userId: string,
  yearMonth: string,
): Promise<UserMonthlyRevenueSummary> {
  const { start, end } = utcMonthRange(yearMonth)
  const rows = await db
    .select()
    .from(billingRevenueLedger)
    .where(
      and(
        eq(billingRevenueLedger.userId, userId),
        eq(billingRevenueLedger.currency, "usd"),
        gte(billingRevenueLedger.occurredAt, start),
        lt(billingRevenueLedger.occurredAt, end),
      ),
    )

  let grossExTaxCents = 0
  let stripeFeeCents = 0
  let refundCents = 0
  let disputeOpened = 0
  let disputeWon = 0
  let disputeFeeCents = 0

  for (const row of rows) {
    switch (row.eventType) {
      case "charge":
        grossExTaxCents += row.grossCents - row.taxCents
        stripeFeeCents += row.stripeFeeCents
        break
      case "refund":
        refundCents += row.grossCents
        break
      case "dispute_opened":
        disputeOpened += row.grossCents
        disputeFeeCents += row.stripeFeeCents
        break
      case "dispute_won":
        disputeWon += row.grossCents
        break
      case "dispute_lost":
        disputeFeeCents += row.stripeFeeCents
        break
      default:
        break
    }
  }

  return {
    yearMonth,
    grossExTaxCents,
    stripeFeeCents,
    refundCents,
    disputeCents: disputeOpened - disputeWon,
    disputeFeeCents,
    currency: "usd",
  }
}