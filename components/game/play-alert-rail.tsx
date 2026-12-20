"use client"

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import play from "./play.module.css"

export interface PlayAlertRailProps {
  children: ReactNode
  className?: string
}

/** Vertical stack for inline play alerts — avoids overlapping fixed banners. */
export function PlayAlertRail({ children, className }: PlayAlertRailProps) {
  return (
    <div
      className={cn(play.alertRail, "flex flex-col gap-1 shrink-0", className)}
      data-testid="play-alert-rail"
    >
      {children}
    </div>
  )
}