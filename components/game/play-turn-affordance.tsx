"use client"

import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import play from "./play.module.css"

export interface PlayTurnAffordanceProps {
  isMultiplayer?: boolean
  isMyTurn?: boolean
  turnPlayerName?: string | null
  turnBusy?: boolean
  streaming?: boolean
  muted?: boolean
  className?: string
}

/**
 * Single status strip for whose turn it is and whether the DM is still writing.
 */
export function PlayTurnAffordance({
  isMultiplayer,
  isMyTurn,
  turnPlayerName,
  turnBusy,
  streaming,
  muted,
  className,
}: PlayTurnAffordanceProps) {
  if (muted) {
    return (
      <div
        className={cn(play.turnStrip, "border-amber-500/35 bg-amber-500/10 text-amber-100", className)}
        role="status"
        data-testid="play-turn-affordance"
      >
        <span className="size-2 rounded-full bg-amber-400 shrink-0" aria-hidden />
        The host has muted you for this scene.
      </div>
    )
  }

  if (streaming) {
    return (
      <div
        className={cn(play.turnStrip, "border-accent/40 bg-accent/10 text-accent-foreground", className)}
        role="status"
        data-testid="play-turn-affordance"
      >
        <Loader2 className="size-4 shrink-0 animate-spin text-accent" aria-hidden />
        The Dungeon Master is narrating…
      </div>
    )
  }

  if (turnBusy && !streaming) {
    return (
      <div
        className={cn(play.turnStrip, "border-primary/35 bg-primary/10 text-primary", className)}
        role="status"
        data-testid="play-turn-affordance"
      >
        <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />
        Waiting for the narrator…
      </div>
    )
  }

  if (isMultiplayer) {
    return (
      <div
        className={cn(
          play.turnStrip,
          isMyTurn
            ? "border-primary/45 bg-primary/12 text-primary"
            : "border-border bg-muted/40 text-muted-foreground",
          className,
        )}
        role="status"
        data-testid="play-turn-affordance"
      >
        <span
          className={cn(
            "size-2 rounded-full shrink-0",
            isMyTurn ? "bg-primary motion-safe:animate-pulse" : "bg-muted-foreground/70",
          )}
          aria-hidden
        />
        {isMyTurn
          ? "Your turn — describe what you do."
          : `Waiting for ${turnPlayerName || "another adventurer"}…`}
      </div>
    )
  }

  return null
}