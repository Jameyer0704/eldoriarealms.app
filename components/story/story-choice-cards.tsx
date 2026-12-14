"use client"

import { parseStakedChoice, stakeDisplayLabel } from "@/lib/game/dm-choices"
import { cn } from "@/lib/utils"

export function StoryChoiceCards({
  choices,
  onSelect,
  disabled,
}: {
  choices: string[]
  onSelect: (choice: string) => void
  disabled?: boolean
}) {
  if (choices.length === 0) return null

  return (
    <div className="mt-5 pt-4 border-t border-border space-y-2.5">
      <p className="text-base text-muted-foreground">What do you do?</p>
      <ul className="flex flex-col gap-2.5">
        {choices.map((choice, index) => {
          const { text, stake } = parseStakedChoice(choice, index)
          const label = stakeDisplayLabel(stake)
          return (
            <li key={`${choice}-${index}`}>
              <button
                type="button"
                disabled={disabled}
                aria-label={`${label}: ${text}`}
                onClick={() => onSelect(choice)}
                className={cn(
                  "touch-target group w-full text-left flex flex-col gap-1 min-h-11 px-4 py-3 rounded-2xl",
                  "border border-border bg-card",
                  "active:scale-[0.98] transition-transform",
                  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  "disabled:opacity-50 disabled:pointer-events-none",
                )}
              >
                <span className="text-base text-muted-foreground font-sans">{label}</span>
                <span className="font-display text-base leading-snug text-foreground">{text}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}