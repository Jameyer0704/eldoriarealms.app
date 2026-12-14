"use client"

// Approach pills: Bold, Charming, Cautious, Tender, Witty
import { APPROACHES, type ApproachId } from "@/lib/game/approach"
import { cn } from "@/lib/utils"

export function ApproachPills({
  value,
  onChange,
  disabled,
}: {
  value: ApproachId | null
  onChange: (next: ApproachId | null) => void
  disabled?: boolean
}) {
  return (
    <div className="mx-auto mb-2 w-full min-w-0 max-w-3xl" role="group" aria-label="Approach">
      <p className="text-[10px] font-display tracking-[0.18em] uppercase text-muted-foreground text-center mb-1.5 md:sr-only">
        Approach
      </p>
      <div className="flex flex-wrap gap-2">
        {APPROACHES.map((row) => (
          <button
            key={row.id}
            type="button"
            aria-pressed={value === row.id}
            disabled={disabled}
            className={cn(
              "min-h-11 rounded-full border px-3 text-base",
              value === row.id ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card text-foreground",
            )}
            onClick={() => onChange(value === row.id ? null : row.id)}
          >
            {row.label}
          </button>
        ))}
      </div>
    </div>
  )
}