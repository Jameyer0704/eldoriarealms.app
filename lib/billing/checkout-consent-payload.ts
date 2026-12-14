import { CHECKOUT_TERMS_VERSION } from "@/lib/legal/checkout-terms"

export function checkoutConsentPayload(consentChecked: boolean) {
  return {
    consent: consentChecked ? (true as const) : false,
    termsVersion: CHECKOUT_TERMS_VERSION,
  }
}

export { CHECKOUT_TERMS_VERSION }