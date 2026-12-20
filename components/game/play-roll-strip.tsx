"use client"

import { Button } from "@/components/ui/button"
import play from "./play.module.css"
import { cn } from "@/lib/utils"

export interface PlayRollStripProps {
  label: string
  purpose?: string
  actionLabel: string
  disabled?: boolean
  onAction: () => void
  className?: string
}

/** Compact roll-required bar docked above the composer (replaces scattered banner). */
export function PlayRollStrip({
  label,
  purpose,
  actionLabel,
  disabled,
  onAction,
  className,
}: PlayRollStripProps) {
  return (
    <div
      className={cn(
        play.rollStrip,
        "flex items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2",
        className,
      )}
      role="status"
      data-testid="play-roll-strip"
    >
      <div className="min-w-0 text-sm">
        <p className="font-medium text-foreground tabular-nums">{label}</p>
        {purpose ? (
          <p className="text-xs text-muted-foreground line-clamp-2 break-words">{purpose}</p>
        ) : null}
      </div>
      <Button
        type="button"
        size="sm"
        disabled={disabled}
        className="min-h-11 shrink-0"
        onClick={onAction}
      >
        {actionLabel}
      </Button>
    </div>
  )
}