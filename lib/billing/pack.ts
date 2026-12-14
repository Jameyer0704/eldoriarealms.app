/**
 * Pure readers for Stripe objects the webhook handler turns into turn-pack
 * credits. No Stripe SDK and no database, so the rules can be unit tested.
 *
 * A pack is granted only when the Checkout Session is a one-time payment we
 * created (metadata.kind === "turn_pack"), it names a user, and Stripe says
 * the payment is paid. `checkout.session.completed` can arrive while a delayed
 * payment method is still unpaid; that event must not grant credits. The
 * later `checkout.session.async_payment_succeeded` event does.
 */

export interface CheckoutSnapshot {
  id?: string
  mode?: string
  payment_status?: string
  client_reference_id?: string | null
  metadata?: Record<string, string> | null
  payment_intent?: string | { id?: string } | null
}

export interface TurnPackGrant {
  userId: string
  turns: number
  checkoutSessionId: string
  paymentIntentId: string | null
}

export interface KeepsakePackGrant {
  userId: string
  product: string
  checkoutSessionId: string
  paymentIntentId: string | null
  markerTurns: number
}

const MAX_PACK_TURNS = 10_000

export function paymentIntentId(value: unknown): string | null {
  if (typeof value === "string" && value.length > 0) return value
  if (value && typeof value === "object" && "id" in value) {
    const id = (value as { id?: unknown }).id
    if (typeof id === "string" && id.length > 0) return id
  }
  return null
}

export function keepsakeGrantFromCheckout(session: CheckoutSnapshot): KeepsakePackGrant | null {
  if (!session.id) return null
  if (session.mode !== "payment") return null
  if (session.payment_status !== "paid") return null
  const metadata = session.metadata ?? {}
  if (metadata.kind !== "keepsake_pack") return null
  const userId = metadata.userId || session.client_reference_id || ""
  if (!userId) return null
  const product = metadata.product?.trim() ?? ""
  const markerTurns = Number(metadata.markerTurns)
  if (!product || !Number.isInteger(markerTurns) || markerTurns < 910_001) return null
  return {
    userId,
    product,
    checkoutSessionId: session.id,
    paymentIntentId: paymentIntentId(session.payment_intent),
    markerTurns,
  }
}

export function turnPackGrantFromCheckout(session: CheckoutSnapshot): TurnPackGrant | null {
  if (!session.id) return null
  if (session.mode !== "payment") return null
  if (session.payment_status !== "paid") return null
  const metadata = session.metadata ?? {}
  if (metadata.kind !== "turn_pack") return null
  const userId = metadata.userId || session.client_reference_id || ""
  if (!userId) return null
  const turns = Number(metadata.turns)
  if (!Number.isInteger(turns) || turns <= 0 || turns > MAX_PACK_TURNS) return null
  return {
    userId,
    turns,
    checkoutSessionId: session.id,
    paymentIntentId: paymentIntentId(session.payment_intent),
  }
}

/** Charge and dispute objects both carry a payment_intent we can match to a pack. */
export function paymentIntentFromStripeObject(
  object: Record<string, unknown> | undefined,
): string | null {
  if (!object) return null
  return paymentIntentId(object.payment_intent)
}
