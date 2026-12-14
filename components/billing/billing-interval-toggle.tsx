"use client"

import { cn } from "@/lib/utils"
import type { BillingInterval } from "@/lib/billing/plan-ids"

export function BillingIntervalToggle({
  value,
  onChange,
  className,
}: {
  value: BillingInterval
  onChange: (v: BillingInterval) => void
  className?: string
}) {
  return (
    <div
      className={cn(
        "inline-flex max-w-full flex-wrap rounded-full border border-border bg-card p-1 text-base",
        className,
      )}
      role="group"
      aria-label="Billing interval"
    >
      <button
        type="button"
        className={cn(
          "min-h-11 rounded-full px-4 text-base transition-colors",
          value === "month" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
        )}
        onClick={() => onChange("month")}
      >
        Monthly
      </button>
      <button
        type="button"
        className={cn(
          "min-h-11 rounded-full px-4 text-base transition-colors inline-flex items-center gap-2",
          value === "year" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
        )}
        onClick={() => onChange("year")}
      >
        Yearly
        <span className="text-base text-primary-foreground/80">two months free</span>
      </button>
    </div>
  )
}