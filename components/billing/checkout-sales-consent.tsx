"use client"

import Link from "next/link"
import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"

const WITHDRAWAL_LINE =
  "I request immediate access and acknowledge I lose my right of withdrawal."

export function CheckoutSalesConsent({
  checked,
  onCheckedChange,
  showWithdrawalWaiver,
  className,
}: {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  showWithdrawalWaiver: boolean
  className?: string
}) {
  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border/70 bg-card/40 p-3",
        className,
      )}
    >
      <Checkbox
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value === true)}
        className="mt-0.5 size-5 shrink-0"
        aria-required
      />
      <span className="text-base leading-snug text-foreground">
        I agree to the{" "}
        <Link href="/terms" className="text-primary underline underline-offset-2">
          Terms of Service
        </Link>{" "}
        and understand all sales are final and non-refundable.
        {showWithdrawalWaiver ? (
          <>
            <br />
            <span className="text-muted-foreground">{WITHDRAWAL_LINE}</span>
          </>
        ) : null}
      </span>
    </label>
  )
}