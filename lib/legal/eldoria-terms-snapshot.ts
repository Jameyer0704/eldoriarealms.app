import { createHash } from "node:crypto"
import { ELDORIA_REFUND_VERSION, ELDORIA_TERMS_VERSION } from "./eldoria-meta"

/**
 * Canonical plaintext for SHA-256 at checkout (terms + refund policy versions shown in box A).
 * Update when published legal text changes.
 */
export const ELDORIA_CHECKOUT_LEGAL_SNAPSHOT = `Terms ${ELDORIA_TERMS_VERSION} and Refund Policy ${ELDORIA_REFUND_VERSION} for Eldoria: Living Realms. All sales are final and non-refundable except where the law requires a refund. Disputes: individual arbitration (Terms section 12) with 30-day opt-out. United States only for paid purchases. Subscriptions renew automatically until cancelled at /account.`

export function eldoriaCheckoutLegalHash(): string {
  return createHash("sha256").update(ELDORIA_CHECKOUT_LEGAL_SNAPSHOT, "utf8").digest("hex")
}