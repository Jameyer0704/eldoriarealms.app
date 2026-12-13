"use client"

import type { DifficultyMode } from "@/lib/game/difficulty"
import { cn } from "@/lib/utils"

const OPTIONS: { mode: DifficultyMode; label: string; help: string }[] = [
  { mode: "story", label: "Story", help: "Fights bend so the tale continues." },
  { mode: "standard", label: "Standard", help: "A fair fight, and a rescue if you fall." },
  { mode: "hard", label: "Hard", help: "Hits land harder. Falling still keeps your save." },
]

export function DifficultyPicker({
  value,
  onChange,
  name = "campaign-difficulty",
  variant = "cards",
}: {
  value: DifficultyMode
  onChange: (mode: DifficultyMode) => void
  name?: string
  variant?: "cards" | "pills"
}) {
  const selectedHelp = OPTIONS.find((opt) => opt.mode === value)?.help ?? ""

  if (variant === "pills") {
    return (
      <div className="space-y-1.5">
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Campaign difficulty">
          {OPTIONS.map((opt) => {
            const selected = value === opt.mode
            return (
              <button
                key={opt.mode}
                type="button"
                name={name}
                aria-pressed={selected}
                className={cn(
                  "min-h-[44px] rounded-full border px-2 text-center text-sm font-medium",
                  selected
                    ? "border-primary bg-primary/15 text-foreground"
                    : "border-primary/25 bg-muted/30 text-muted-foreground",
                )}
                onClick={() => onChange(opt.mode)}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
        <p className="text-center text-xs text-muted-foreground">{selectedHelp}</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label="Campaign difficulty">
      {OPTIONS.map((opt) => {
        const selected = value === opt.mode
        return (
          <button
            key={opt.mode}
            type="button"
            name={name}
            aria-pressed={selected}
            className={cn(
              "min-h-11 text-sm rounded-md border px-2 py-2 text-left flex flex-col justify-center",
              selected ? "border-primary bg-primary/5" : "border-border bg-muted/30",
            )}
            onClick={() => onChange(opt.mode)}
          >
            <span className="font-medium">{opt.label}</span>
            <span className="text-xs text-muted-foreground leading-snug">{opt.help}</span>
          </button>
        )
      })}
    </div>
  )
}