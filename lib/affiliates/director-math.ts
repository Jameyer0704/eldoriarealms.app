export interface DirectorLinkStats {
  linkId: string | null
  code: string
  label: string
  clicks: number
  signups: number
  conversions: number
}

export interface DirectorPayoutOwed {
  affiliateId: string
  code: string
  payableCents: number
  pendingHoldCents: number
  paidCents: number
  owedCents: number
}

const CONVERTING_STATUSES = new Set(["active", "trialing", "past_due"])

export function conversionFromSubscription(input: {
  referredUserId: string
  stripeSubscriptionId: string | null
  status: string | null
}): boolean {
  void input.referredUserId
  const subId = input.stripeSubscriptionId?.trim()
  if (!subId) return false
  const status = (input.status ?? "").toLowerCase()
  return CONVERTING_STATUSES.has(status)
}

export function owedCents(input: { payableCents: number; pendingHoldCents: number }): number {
  const total = input.payableCents + input.pendingHoldCents
  return total > 0 ? total : 0
}