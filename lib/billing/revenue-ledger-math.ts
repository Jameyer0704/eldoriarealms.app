import { estimateStripeFeeCents } from "@/lib/billing/net-profit"

export type RevenueEventType =
  | "charge"
  | "refund"
  | "dispute_opened"
  | "dispute_won"
  | "dispute_lost"

export interface RevenueLedgerDraft {
  stripeEventId: string
  stripeObjectId: string
  eventType: RevenueEventType
  grossCents: number
  taxCents: number
  stripeFeeCents: number
  netCents: number
  currency: string
  stripeInvoiceId: string | null
  stripePaymentIntentId: string | null
  feeEstimated: boolean
  occurredAt: Date
  stripeCustomerId: string | null
  userIdHint: string | null
}

/** Sum `fee` on expanded Stripe balance transactions. String ids count as unknown. */
export function sumBalanceTransactionFees(value: unknown): number | null {
  if (!Array.isArray(value) || value.length === 0) return null
  let fee = 0
  let found = false
  for (const entry of value) {
    if (!entry || typeof entry !== "object" || !("fee" in entry)) continue
    const amount = (entry as { fee?: unknown }).fee
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 0) continue
    fee += amount
    found = true
  }
  return found ? fee : null
}

function asStringId(value: unknown): string | null {
  if (typeof value === "string" && value.length > 0) return value
  if (value && typeof value === "object" && "id" in value) {
    const id = (value as { id?: unknown }).id
    if (typeof id === "string" && id.length > 0) return id
  }
  return null
}

function invoiceTaxCents(invoice: Record<string, unknown>, grossCents: number): number {
  const amounts = invoice.total_tax_amounts
  let tax = 0
  if (Array.isArray(amounts)) {
    for (const entry of amounts) {
      if (entry && typeof entry === "object" && typeof (entry as { amount?: number }).amount === "number") {
        tax += (entry as { amount: number }).amount
      }
    }
  } else if (typeof invoice.tax === "number") {
    tax = invoice.tax
  }
  return Math.min(Math.max(0, tax), grossCents)
}

function chargeFee(
  grossCents: number,
  balanceTransactionFeeCents?: number | null,
): { stripeFeeCents: number; feeEstimated: boolean } {
  if (
    balanceTransactionFeeCents != null &&
    Number.isInteger(balanceTransactionFeeCents) &&
    balanceTransactionFeeCents >= 0
  ) {
    return { stripeFeeCents: balanceTransactionFeeCents, feeEstimated: false }
  }
  return { stripeFeeCents: estimateStripeFeeCents(grossCents), feeEstimated: true }
}

function invoiceOccurredAt(invoice: Record<string, unknown>): Date {
  const transitions = invoice.status_transitions as { paid_at?: number } | undefined
  if (transitions?.paid_at) return new Date(transitions.paid_at * 1000)
  if (typeof invoice.created === "number") return new Date(invoice.created * 1000)
  return new Date()
}

export function draftsFromStripeEvent(input: {
  eventId: string
  eventType: string
  object: Record<string, unknown> | undefined
  priorRefundedCents?: number
  balanceTransactionFeeCents?: number | null
}): RevenueLedgerDraft[] {
  const object = input.object
  if (!object) return []

  const eventId = input.eventId
  const type = input.eventType

  if (type === "invoice.paid") {
    const grossCents = typeof object.amount_paid === "number" ? object.amount_paid : 0
    if (grossCents <= 0) return []
    const taxCents = invoiceTaxCents(object, grossCents)
    const currency = typeof object.currency === "string" ? object.currency.toLowerCase() : "usd"
    const fee = chargeFee(grossCents, input.balanceTransactionFeeCents)
    return [
      {
        stripeEventId: eventId,
        stripeObjectId: asStringId(object.id) ?? eventId,
        eventType: "charge",
        grossCents,
        taxCents,
        stripeFeeCents: fee.stripeFeeCents,
        netCents: grossCents - taxCents - fee.stripeFeeCents,
        currency,
        stripeInvoiceId: asStringId(object.id),
        stripePaymentIntentId: asStringId(object.payment_intent),
        feeEstimated: fee.feeEstimated,
        occurredAt: invoiceOccurredAt(object),
        stripeCustomerId: asStringId(object.customer),
        userIdHint: null,
      },
    ]
  }

  if (type === "checkout.session.completed" || type === "checkout.session.async_payment_succeeded") {
    if (object.mode !== "payment" || object.payment_status !== "paid") return []
    const grossCents = typeof object.amount_total === "number" ? object.amount_total : 0
    if (grossCents <= 0) return []
    const details = object.total_details as { amount_tax?: number } | undefined
    const taxCents = Math.min(
      Math.max(0, details?.amount_tax ?? 0),
      grossCents,
    )
    const currency = typeof object.currency === "string" ? object.currency.toLowerCase() : "usd"
    const fee = chargeFee(grossCents, input.balanceTransactionFeeCents)
    const metadata = (object.metadata ?? {}) as Record<string, string>
    const userIdHint =
      metadata.userId ||
      (typeof object.client_reference_id === "string" ? object.client_reference_id : null)
    return [
      {
        stripeEventId: eventId,
        stripeObjectId: asStringId(object.id) ?? eventId,
        eventType: "charge",
        grossCents,
        taxCents,
        stripeFeeCents: fee.stripeFeeCents,
        netCents: grossCents - taxCents - fee.stripeFeeCents,
        currency,
        stripeInvoiceId: null,
        stripePaymentIntentId: asStringId(object.payment_intent),
        feeEstimated: fee.feeEstimated,
        occurredAt:
          typeof object.created === "number" ? new Date(object.created * 1000) : new Date(),
        stripeCustomerId: asStringId(object.customer),
        userIdHint,
      },
    ]
  }

  if (type === "charge.refunded") {
    const cumulative =
      typeof object.amount_refunded === "number" ? object.amount_refunded : 0
    const delta = cumulative - (input.priorRefundedCents ?? 0)
    if (delta <= 0) return []
    const currency = typeof object.currency === "string" ? object.currency.toLowerCase() : "usd"
    return [
      {
        stripeEventId: eventId,
        stripeObjectId: asStringId(object.id) ?? eventId,
        eventType: "refund",
        grossCents: delta,
        taxCents: 0,
        stripeFeeCents: 0,
        netCents: -delta,
        currency,
        stripeInvoiceId: null,
        stripePaymentIntentId: asStringId(object.payment_intent),
        feeEstimated: true,
        occurredAt: new Date(),
        stripeCustomerId: asStringId(object.customer),
        userIdHint: null,
      },
    ]
  }

  if (type === "charge.dispute.created") {
    const grossCents = typeof object.amount === "number" ? object.amount : 0
    if (grossCents <= 0) return []
    const currency = typeof object.currency === "string" ? object.currency.toLowerCase() : "usd"
    let stripeFeeCents = 0
    let feeEstimated = true
    if (
      input.balanceTransactionFeeCents != null &&
      Number.isInteger(input.balanceTransactionFeeCents) &&
      input.balanceTransactionFeeCents >= 0
    ) {
      stripeFeeCents = input.balanceTransactionFeeCents
      feeEstimated = false
    }
    return [
      {
        stripeEventId: eventId,
        stripeObjectId: asStringId(object.id) ?? eventId,
        eventType: "dispute_opened",
        grossCents,
        taxCents: 0,
        stripeFeeCents,
        netCents: -(grossCents + stripeFeeCents),
        currency,
        stripeInvoiceId: null,
        stripePaymentIntentId: asStringId(object.payment_intent),
        feeEstimated,
        occurredAt: new Date(),
        stripeCustomerId: null,
        userIdHint: null,
      },
    ]
  }

  if (type === "charge.dispute.closed") {
    const status = typeof object.status === "string" ? object.status : ""
    const amount = typeof object.amount === "number" ? object.amount : 0
    const currency = typeof object.currency === "string" ? object.currency.toLowerCase() : "usd"
    if (status === "won") {
      return [
        {
          stripeEventId: eventId,
          stripeObjectId: asStringId(object.id) ?? eventId,
          eventType: "dispute_won",
          grossCents: amount,
          taxCents: 0,
          stripeFeeCents: 0,
          netCents: amount,
          currency,
          stripeInvoiceId: null,
          stripePaymentIntentId: asStringId(object.payment_intent),
          feeEstimated: false,
          occurredAt: new Date(),
          stripeCustomerId: null,
          userIdHint: null,
        },
      ]
    }
    if (status === "lost") {
      let stripeFeeCents = 0
      let feeEstimated = true
      if (
        input.balanceTransactionFeeCents != null &&
        Number.isInteger(input.balanceTransactionFeeCents) &&
        input.balanceTransactionFeeCents >= 0
      ) {
        stripeFeeCents = input.balanceTransactionFeeCents
        feeEstimated = false
      }
      return [
        {
          stripeEventId: eventId,
          stripeObjectId: asStringId(object.id) ?? eventId,
          eventType: "dispute_lost",
          grossCents: 0,
          taxCents: 0,
          stripeFeeCents,
          netCents: 0,
          currency,
          stripeInvoiceId: null,
          stripePaymentIntentId: asStringId(object.payment_intent),
          feeEstimated,
          occurredAt: new Date(),
          stripeCustomerId: null,
          userIdHint: null,
        },
      ]
    }
    return []
  }

  return []
}

export {
  foldRevenueRows,
  type FoldedRevenue,
  type RevenueLedgerRow,
} from "@/lib/billing/margin-cohorts"

export { estimateStripeFeeCents }