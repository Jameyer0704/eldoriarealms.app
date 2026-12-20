"use client"

import type { ReactNode } from "react"
import { ChevronUp } from "lucide-react"
import { cn } from "@/lib/utils"
import play from "./play.module.css"

export interface PlayNarrationSheetProps {
  expanded: boolean
  onExpandedChange: (open: boolean) => void
  children: ReactNode
  previewLabel?: string
  className?: string
}

/**
 * Bottom-anchored narration surface over the world. Collapsed = peek handle;
 * expanded = readable log for DM responses.
 */
export function PlayNarrationSheet({
  expanded,
  onExpandedChange,
  children,
  previewLabel = "Story",
  className,
}: PlayNarrationSheetProps) {
  return (
    <div
      className={cn(
        play.narrationSheet,
        expanded ? play.narrationSheetOpen : play.narrationSheetPeek,
        className,
      )}
      data-testid="play-narration-sheet"
      data-expanded={expanded}
    >
      <button
        type="button"
        className="flex min-h-11 w-full items-center justify-center gap-2 border-b border-border/60 px-4 text-sm font-medium text-foreground touch-manipulation"
        aria-expanded={expanded}
        aria-controls="adventure-log"
        onClick={() => onExpandedChange(!expanded)}
      >
        <ChevronUp
          className={cn("size-4 shrink-0 transition-transform", expanded && "rotate-180")}
          aria-hidden
        />
        {expanded ? "Minimize story" : previewLabel}
      </button>
      <div
        id="adventure-log"
        className={cn(
          "min-h-0 min-w-0 flex-1 overflow-hidden",
          !expanded && "max-h-0 opacity-0 pointer-events-none",
        )}
        aria-hidden={!expanded}
      >
        {children}
      </div>
    </div>
  )
}