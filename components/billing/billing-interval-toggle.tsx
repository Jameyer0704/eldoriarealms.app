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
        "inline-flex rounded-full border border-primary/25 bg-card/60 p-1 text-xs font-medium",
        className,
      )}
      role="group"
      aria-label="Billing interval"
    >
      <button
        type="button"
        className={cn(
          "rounded-full px-4 py-1.5 transition-colors",
          value === "month" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
        )}
        onClick={() => onChange("month")}
      >
        Monthly
      </button>
      <button
        type="button"
        className={cn(
          "rounded-full px-4 py-1.5 transition-colors flex items-center gap-1.5",
          value === "year" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
        )}
        onClick={() => onChange("year")}
      >
        Yearly
        <span className="rounded-full bg-amber-500/20 text-amber-200 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide">
          2 mo free
        </span>
      </button>
    </div>
  )
}