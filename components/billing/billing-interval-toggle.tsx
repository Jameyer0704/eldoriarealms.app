"use client"

import { cn } from "@/lib/utils"
import type { BillingInterval } from "@/lib/billing/plan-ids"

export function BillingIntervalToggle({
  value,
  onChange,
  className,
  annualSavingsHint,
}: {
  value: BillingInterval
  onChange: (v: BillingInterval) => void
  className?: string
  /** Shown under the toggle when yearly is selected (e.g. “Save up to $40/year”). */
  annualSavingsHint?: string | null
}) {
  return (
    <div className={cn("min-w-0 max-w-full space-y-2", className)}>
      <div
        className="grid w-full max-w-md grid-cols-2 gap-1 rounded-xl border-2 border-primary/30 bg-card p-1 text-base shadow-sm"
        role="group"
        aria-label="Billing interval"
      >
        <button
          type="button"
          className={cn(
            "min-h-11 rounded-lg px-3 text-base font-medium transition-colors",
            value === "month"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
          onClick={() => onChange("month")}
        >
          Monthly
        </button>
        <button
          type="button"
          className={cn(
            "min-h-11 rounded-lg px-3 text-base font-medium transition-colors flex flex-col items-center justify-center gap-0.5 leading-tight",
            value === "year"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
          onClick={() => onChange("year")}
        >
          <span>Annual</span>
          <span
            className={cn(
              "text-[11px] font-normal",
              value === "year" ? "text-primary-foreground/90" : "text-primary",
            )}
          >
            2 months free
          </span>
        </button>
      </div>
      {value === "year" && annualSavingsHint ? (
        <p className="text-base font-medium text-primary break-words" role="status">
          {annualSavingsHint}
        </p>
      ) : value !== "year" ? (
        <p className="text-sm text-muted-foreground break-words">
          Switch to annual billing to get about two months free every year.
        </p>
      ) : null}
    </div>
  )
}