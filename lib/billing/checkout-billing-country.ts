import "server-only"
import { eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { checkoutConsentLog } from "@/lib/db/schema"
import { updateCheckoutConsentBillingCountry } from "@/lib/billing/checkout-consent"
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

/** Flags consent log when Stripe billing address country is not US. Does not change fulfillment or auto-refund. */
export async function flagNonUsCheckoutBillingCountry(
  object: Record<string, unknown> | undefined,
): Promise<void> {
  if (!object || typeof object.id !== "string") return
  const country = billingCountryFromCheckoutObject(object)
  if (!country) return

  const flagged = country !== "US"
  await updateCheckoutConsentBillingCountry({
    stripeSessionId: object.id,
    billingCountry: country,
    flaggedNonUs: flagged,
  })

  if (flagged) {
    const updated = await db
      .select({ id: checkoutConsentLog.id })
      .from(checkoutConsentLog)
      .where(eq(checkoutConsentLog.stripeSessionId, object.id))
    logger.warn("checkout_flagged_non_us_billing", {
      sessionId: object.id,
      billingCountry: country,
      consentRows: updated.length,
    })
  }
}