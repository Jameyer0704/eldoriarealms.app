import { ELDORIA_CANCEL_PATH, ELDORIA_PRODUCT_NAME, ELDORIA_TERMS_VERSION } from "./eldoria-meta"

const CANCEL_DISPLAY = `Account page (${ELDORIA_CANCEL_PATH})`

export function checkoutTermsCheckboxText(subscription: boolean): string {
  const base = `I agree to the ${ELDORIA_PRODUCT_NAME} Terms of Service and Refund Policy (version ${ELDORIA_TERMS_VERSION}). I understand that all sales are final and non-refundable, except where the law requires a refund, and that disputes are resolved by individual arbitration, not in court or as a class action, unless I opt out within 30 days (Terms section 12).`
  const renewal = subscription
    ? ` I also understand that my subscription renews automatically at the price and interval shown until I cancel, and that I can cancel any time online at ${CANCEL_DISPLAY}.`
    : ""
  return `${base}${renewal}`
}

export const CHECKOUT_US_RESIDENT_CHECKBOX_TEXT =
  "I confirm that I am located in the United States and that my billing address and payment method are in the United States."

export function stripeTermsAcceptanceMessage(subscription: boolean): string {
  return `${checkoutTermsCheckboxText(subscription)} ${CHECKOUT_US_RESIDENT_CHECKBOX_TEXT}`
}

export function stripeSubmitMessage(args: {
  amountLabel: string
  interval: "month" | "year" | "once"
}): string {
  if (args.interval === "once") {
    return `${args.amountLabel} once. All sales are final except where the law requires a refund.`
  }
  const every = args.interval === "year" ? "year" : "month"
  return `${args.amountLabel} every ${every}. Renews until you cancel. Cancel any time in Account.`
}