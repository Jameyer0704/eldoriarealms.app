"use client"

import { ReplyControls } from "@/components/game/command-form"

import type { ChoiceStake } from "@/lib/game/dm-choices"
import { parseStakedChoice, stakeDisplayLabel } from "@/lib/game/dm-choices"
import { cn } from "@/lib/utils"

function stakeAccentClass(stake: ChoiceStake | null): string {
  if (stake === "risk") return "border-l-destructive"
  if (stake === "heart") return "border-l-romance"
  if (stake === "wit") return "border-l-[var(--el-teal)]"
  return "border-l-[var(--gold-deep)]"
}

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
          data-reply={text}
          disabled={disabled}
          aria-label={ariaLabel}
          onClick={() => onSelect(choice)}
          className={cn(
            "touch-target group w-full min-h-[52px] sm:min-h-12 text-left flex flex-col justify-center gap-1",
            "border-l-[3px] pl-[13px] pr-4 py-3 rounded-lg",
            stakeAccentClass(stake),
            "border border-[color-mix(in_srgb,var(--el-border-strong)_40%,transparent)] bg-popover",
            "motion-safe:active:scale-[0.98] motion-safe:transition-transform motion-safe:duration-[var(--el-dur-instant)]",
            "hover:bg-overlay/60",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            "disabled:opacity-50 disabled:pointer-events-none",
          )}
        >
          {stake !== null ? (
            <span className="text-[13px] font-medium uppercase tracking-[0.08em] text-muted-foreground font-sans">
              {stakeDisplayLabel(stake)}
            </span>
          ) : null}
          <span className="font-display text-base sm:text-[17px] leading-snug text-foreground">{text}</span>
        </button>
      </li>
    )
  })
  return (
    <div className="mt-3 border-t border-primary/25 pt-3 space-y-2">
      <p className="font-display text-lg text-primary">What do you do?</p>
      <ReplyControls disabled={disabled}>
        <ul className="flex flex-col gap-2">{buttons.slice(0, 3)}</ul>
        {buttons.length > 3 && (
          <details>
            <summary className="min-h-11 cursor-pointer py-3 text-primary touch-target">More choices</summary>
            <ul className="flex flex-col gap-2">{buttons.slice(3)}</ul>
          </details>
        )}
      </ReplyControls>
    </div>
  )
}
