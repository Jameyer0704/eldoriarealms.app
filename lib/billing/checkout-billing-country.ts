import "server-only"
import { eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { checkoutConsentLog } from "@/lib/db/schema"
import { logger } from "@/lib/logger"

export function billingCountryFromCheckoutObject(
  object: Record<string, unknown>,
): string | null {
  const details = object.customer_details
  if (!details || typeof details !== "object") return null
  const address = (details as { address?: { country?: unknown } }).address
  if (!address || typeof address !== "object") return null
  const country = (address as { country?: unknown }).country
  if (typeof country !== "string" || !country.trim()) return null
  return country.trim().toUpperCase()
}

/** Flags consent log when Stripe billing address country is not US. Does not change fulfillment. */
export async function flagNonUsCheckoutBillingCountry(
  object: Record<string, unknown> | undefined,
): Promise<void> {
  if (!object || typeof object.id !== "string") return
  const country = billingCountryFromCheckoutObject(object)
  if (!country || country === "US") return

  const updated = await db
    .update(checkoutConsentLog)
    .set({ flaggedNonUs: true })
    .where(eq(checkoutConsentLog.stripeSessionId, object.id))
    .returning({ id: checkoutConsentLog.id })

  logger.warn("checkout_flagged_non_us_billing", {
    sessionId: object.id,
    billingCountry: country,
    consentRowsUpdated: updated.length,
  })
}