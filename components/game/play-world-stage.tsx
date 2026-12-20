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
      <div className={play.worldSlot} data-testid="play-world-slot">
        {viewport}
      </div>
      {overlayTop ? (
        <div className={cn(play.worldOverlayTop, "pointer-events-none [&_*]:pointer-events-auto")}>
          {overlayTop}
        </div>
      ) : null}
      {chrome ? <div className={play.worldChrome}>{chrome}</div> : null}
    </section>
  )
}