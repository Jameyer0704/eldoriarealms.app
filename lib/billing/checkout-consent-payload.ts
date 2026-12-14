import { CHECKOUT_TERMS_VERSION } from "@/lib/legal/checkout-terms"
import {
  CHECKOUT_US_RESIDENT_CHECKBOX_TEXT,
  checkoutTermsCheckboxText,
} from "@/lib/legal/checkout-consent-copy"

export function checkoutConsentPayload(
  subscription: boolean,
  termsChecked: boolean,
  usChecked: boolean,
  pageUrl: string,
) {
  return {
    consentTerms: termsChecked ? (true as const) : false,
    consentUsResident: usChecked ? (true as const) : false,
    termsVersion: CHECKOUT_TERMS_VERSION,
    pageUrl,
    termsCheckboxText: checkoutTermsCheckboxText(subscription),
    usCheckboxText: CHECKOUT_US_RESIDENT_CHECKBOX_TEXT,
  }
}

export { CHECKOUT_TERMS_VERSION }