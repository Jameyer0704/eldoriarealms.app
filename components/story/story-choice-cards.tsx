"use client"

import { ReplyControls } from "@/components/game/command-form"

import type { ChoiceStake } from "@/lib/game/dm-choices"
import { parseStakedChoice, stakeDisplayLabel } from "@/lib/game/dm-choices"
import { cn } from "@/lib/utils"
import "@/styles/eldoria-theme.css"

function stakeAccentClass(stake: ChoiceStake | null): string {
  if (stake === "risk") return "border-l-[#e03c3c]"
  if (stake === "heart") return "border-l-[#c99a4b]"
  if (stake === "wit") return "border-l-[#66d9cf]"
  return "border-l-[#9a6e2f]"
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
            "touch-target group w-full min-h-[44px] text-left flex items-center gap-3",
            "border-l-[3px] pl-[13px] pr-4 py-3",
            stakeAccentClass(stake),
            "border border-[rgba(182,136,66,0.42)] bg-[linear-gradient(90deg,rgba(44,31,19,0.78),rgba(24,17,12,0.65))]",
            "motion-safe:transition-transform motion-safe:duration-150",
            "hover:border-[#f5d896]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d896]",
            "disabled:opacity-50 disabled:pointer-events-none",
          )}
        >
          <span className="inline-flex h-[22px] w-[22px] rotate-45 items-center justify-center border border-[#c99a4b] bg-[rgba(16,11,8,0.9)] font-[Cinzel,serif] text-[13px] font-extrabold text-[#f5d896]">
            <span className="-rotate-45">{index + 1}</span>
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            {stake !== null ? (
              <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#f5d896] font-[Cinzel,serif]">
                {stakeDisplayLabel(stake)}
              </span>
            ) : null}
            <span className="font-[Fraunces,Georgia,serif] text-base leading-snug text-[#efe3c8]">{text}</span>
          </span>
        </button>
      </li>
    )
  })
  return (
    <div className="mt-3 border-t border-[rgba(201,154,75,0.3)] pt-3 space-y-2">
      <p className="font-[Cinzel,serif] text-sm tracking-[0.1em] uppercase text-[#f5d896]">What do you do?</p>
      <ReplyControls disabled={disabled}>
        <ul className="flex flex-col gap-2">{buttons.slice(0, 3)}</ul>
        {buttons.length > 3 && (
          <details>
            <summary className="min-h-11 cursor-pointer py-3 text-[#f5d896] touch-target">More choices</summary>
            <ul className="flex flex-col gap-2">{buttons.slice(3)}</ul>
          </details>
        )}
      </ReplyControls>
    </div>
  )
}
