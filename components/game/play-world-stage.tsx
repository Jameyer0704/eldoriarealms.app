"use client"

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import play from "./play.module.css"

export interface PlayWorldStageProps {
  /** Primary world renderer (Explore board today; `WorldView2D` when integrated). */
  world: ReactNode
  /** Optional future override — same slot, swapped by parent without layout changes. */
  worldView?: ReactNode
  /** Chrome stacked above the world (alerts, combat bands). */
  overlayTop?: ReactNode
  /** Narration sheet, composer, and docks sit in this column over / below the world. */
  chrome?: ReactNode
  className?: string
}

/**
 * Full-bleed world viewport with shell chrome around it. Does not own explore / Phaser
 * internals — only layout and z-index for integration.
 */
export function PlayWorldStage({
  world,
  worldView,
  overlayTop,
  chrome,
  className,
}: PlayWorldStageProps) {
  const viewport = worldView ?? world
  return (
    <section
      className={cn(play.worldShell, "relative flex min-h-0 min-w-0 flex-1 flex-col", className)}
      data-testid="play-world-stage"
    >
      <div className={cn(play.worldSlot, "min-h-0")} data-testid="play-world-slot">
        <div className="absolute inset-0 h-full w-full min-h-0">{viewport}</div>
      </div>
      {overlayTop ? (
        <div className={cn(play.worldOverlayTop, "pointer-events-none [&_*]:pointer-events-auto")}>
          {overlayTop}
        </div>
      ) : null}
      {chrome ? (
        <div
          className={cn(
            play.worldChrome,
            "pointer-events-none max-md:[&_[data-testid=play-narration-sheet][data-expanded=false]_#adventure-log]:pointer-events-auto",
            "max-md:[&_[data-testid=play-narration-sheet][data-expanded=false]_#adventure-log]:max-h-[5.75rem]",
            "max-md:[&_[data-testid=play-narration-sheet][data-expanded=false]_#adventure-log]:overflow-hidden",
            "max-md:[&_[data-testid=play-narration-sheet][data-expanded=false]_#adventure-log]:opacity-100",
            "max-md:[&_[data-testid=play-narration-sheet][data-expanded=false]_[data-story-event=narration]]:line-clamp-3",
            "[&_*]:pointer-events-auto",
          )}
        >
          {chrome}
        </div>
      ) : null}
    </section>
  )
}