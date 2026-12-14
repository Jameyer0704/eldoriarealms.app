"use client"

import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"
import {
  CHECKOUT_US_RESIDENT_CHECKBOX_TEXT,
  checkoutTermsCheckboxText,
} from "@/lib/legal/checkout-consent-copy"

export function CheckoutDualConsent({
  subscription,
  termsChecked,
  usChecked,
  onTermsCheckedChange,
  onUsCheckedChange,
  className,
}: {
  subscription: boolean
  termsChecked: boolean
  usChecked: boolean
  onTermsCheckedChange: (checked: boolean) => void
  onUsCheckedChange: (checked: boolean) => void
  className?: string
}) {
  const termsCopy = checkoutTermsCheckboxText(subscription)

  return (
    <div className={cn("space-y-3", className)}>
      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border/70 bg-card/40 p-3">
        <Checkbox
          checked={termsChecked}
          onCheckedChange={(value) => onTermsCheckedChange(value === true)}
          className="mt-0.5 size-5 shrink-0"
          aria-required
        />
        <span className="text-base leading-snug text-foreground">{termsCopy}</span>
      </label>
      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border/70 bg-card/40 p-3">
        <Checkbox
          checked={usChecked}
          onCheckedChange={(value) => onUsCheckedChange(value === true)}
          className="mt-0.5 size-5 shrink-0"
          aria-required
        />
        <span className="text-base leading-snug text-foreground">{CHECKOUT_US_RESIDENT_CHECKBOX_TEXT}</span>
      </label>
    </div>
  )
}

export function checkoutDualConsentReady(termsChecked: boolean, usChecked: boolean): boolean {
  return termsChecked && usChecked
}