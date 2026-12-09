"use client"

import { iconForStoryChoice } from "@/lib/ui/choice-icon"
import { cn } from "@/lib/utils"
import { ChevronRight } from "lucide-react"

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
    <div className="mt-5 pt-4 border-t border-[oklch(0.78_0.13_80/0.18)] space-y-2.5">
      <p className="text-[11px] font-display tracking-[0.16em] uppercase text-[oklch(0.87_0.12_88/0.85)]">
        What do you do?
      </p>
      <ul className="flex flex-col gap-2.5">
        {choices.map((choice, index) => {
          const Icon = iconForStoryChoice(choice)
          return (
            <li key={choice}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onSelect(choice)}
                className={cn(
                  "story-choice-card touch-target group w-full text-left flex items-center gap-3 min-h-11 px-4 py-3.5 rounded-xl",
                  "border border-primary/25 bg-[oklch(0.16_0.016_55/0.85)]",
                  "active:border-[oklch(0.78_0.13_80/0.5)] active:bg-[oklch(0.19_0.02_50/0.95)]",
                  "md:hover:border-[oklch(0.78_0.13_80/0.45)] md:hover:bg-[oklch(0.18_0.02_50/0.9)]",
                  "active:scale-[0.98] transition-transform duration-150 touch-manipulation",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(0.78_0.13_80/0.5)]",
                  "disabled:opacity-50 disabled:pointer-events-none",
                  "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1",
                )}
                style={{ animationDelay: `${index * 60}ms` }}
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/12 border border-primary/20 text-primary group-hover:bg-primary/18 transition-colors">
                  <Icon className="size-[1.15rem]" aria-hidden />
                </span>
                <span className="flex-1 text-[15px] sm:text-base leading-snug text-foreground/95 font-sans pr-1">
                  {choice}
                </span>
                <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary shrink-0 transition-colors" aria-hidden />
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}