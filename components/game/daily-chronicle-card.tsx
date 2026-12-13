"use client"

import { Button } from "@/components/ui/button"
import type { DailyChronicleView } from "@/lib/game/daily-chronicle"

export function DailyChronicleCard({
  view,
  disabled,
  onPlay,
}: {
  view: DailyChronicleView
  disabled: boolean
  onPlay: (view: DailyChronicleView) => void
}) {
  return (
    <section
      aria-label="Daily Chronicle"
      className="story-glass-panel min-w-0 max-w-full overflow-hidden rounded-xl p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2 min-w-0">
        <p className="eyebrow">Daily Chronicle</p>
        <p className="text-xs text-muted-foreground shrink-0">{view.badge}</p>
      </div>
      <h2 className="font-display text-xl text-gilt leading-tight break-words">{view.title}</h2>
      <p className="text-sm text-foreground/90 leading-relaxed break-words">{view.tagline}</p>
      <p className="text-sm text-muted-foreground leading-relaxed break-words">{view.premise}</p>
      <p className="text-xs text-muted-foreground break-words">
        {view.settingLabel} · {view.companionLabel}
      </p>
      <Button
        type="button"
        className="touch-target w-full min-h-12 h-12 btn-ember border-0 font-display tracking-wide text-base"
        disabled={disabled}
        onClick={() => onPlay(view)}
      >
        {disabled ? "Opening your book…" : "Play Today's Chronicle"}
      </Button>
    </section>
  )
}