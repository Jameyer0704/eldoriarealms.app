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

  const buttons = choices.map((choice, index) => {
    const { text, stake } = parseStakedChoice(choice, index)
    const ariaLabel = stake !== null ? `${stakeDisplayLabel(stake)}: ${text}` : text
    return (
      <li key={`${choice}-${index}`}>
        <button
          type="button"
          disabled={disabled}
          aria-label={ariaLabel}
          onClick={() => onSelect(choice)}
          className={cn(
            "touch-target group w-full text-left flex flex-col gap-1 min-h-11 px-4 py-3 rounded-2xl",
            "border border-border bg-card",
            "motion-safe:active:scale-[0.98] motion-safe:transition-transform",
            "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            "disabled:opacity-50 disabled:pointer-events-none",
          )}
        >
          {stake !== null ? (
            <span className="text-base text-muted-foreground font-sans">{stakeDisplayLabel(stake)}</span>
          ) : null}
          <span className="font-display text-base leading-snug text-foreground">{text}</span>
        </button>
      </li>
    )
  })
  return (
    <div className="mt-3 border-t border-primary/25 pt-3 space-y-2">
      <p className="font-display text-lg text-primary">What do you do?</p>
      <ul className="flex flex-col gap-2">{buttons.slice(0, 3)}</ul>
      {buttons.length > 3 && (
        <details>
          <summary className="min-h-11 cursor-pointer py-3 text-primary">More choices</summary>
          <ul className="flex flex-col gap-2">{buttons.slice(3)}</ul>
        </details>
      )}
    </div>
  )
}
