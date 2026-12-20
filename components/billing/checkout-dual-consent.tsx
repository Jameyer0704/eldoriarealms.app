"use client"

import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"
import {
  CHECKOUT_US_RESIDENT_CHECKBOX_TEXT,
  checkoutTermsCheckboxText,
} from "@/lib/legal/checkout-consent-copy"

const consentLabelClass =
  "flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border-2 border-[var(--el-border-strong)] bg-card/40 p-3"

const consentCheckboxClass =
  "size-11 shrink-0 rounded-md border-2 border-[var(--el-border-strong)] bg-background data-[state=checked]:border-primary [&_svg]:size-5"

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
      <label className={consentLabelClass}>
        <Checkbox
          checked={termsChecked}
          onCheckedChange={(value) => onTermsCheckedChange(value === true)}
          className={consentCheckboxClass}
          aria-required
        />
        <span className="text-sm leading-snug text-foreground sm:text-base">{termsCopy}</span>
      </label>
      <label className={consentLabelClass}>
        <Checkbox
          checked={usChecked}
          onCheckedChange={(value) => onUsCheckedChange(value === true)}
          className={consentCheckboxClass}
          aria-required
        />
        <span className="text-sm leading-snug text-foreground sm:text-base">
          {CHECKOUT_US_RESIDENT_CHECKBOX_TEXT}
        </span>
      </label>
    </div>
  )
}

export function checkoutDualConsentReady(termsChecked: boolean, usChecked: boolean): boolean {
  return termsChecked && usChecked
}
