"use client"

import { useSyncExternalStore } from "react"
import type { Player } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Menu, DoorOpen, Loader2, Flame, CircleHelp } from "lucide-react"
import { cn } from "@/lib/utils"
import play from "./play.module.css"
import { GameSettingsPanel } from "@/components/hud/settings-panel"
import { HeroPortrait } from "@/components/game/hero-portrait"
import type { MatureCraft } from "@/lib/ai/content-mode"
import type { DifficultyMode } from "@/lib/game/difficulty"
import type { DmLength } from "@/lib/game/dm-length"

// A resumed board can paint before the drawer has an event handler.
const subscribe = () => () => {}
const ready = () => true
const starting = () => false

export interface GameHeaderProps {
  sessionName: string
  currentPlayer: Player
  hpPercent: number
  leftSidebarOpen: boolean
  mobileDrawerOpen: boolean
  isExiting: boolean
  onOpenSidebar: () => void
  onOpenMobileDrawer: () => void
  onSaveAndExit: () => void
  onMatureChange?: (enabled: boolean) => void
  matureCraft?: MatureCraft
  onCraftChange?: (craft: MatureCraft) => void
  onFadeToBlack?: () => void
  turnsLabel?: string | null
  turnsExhausted?: boolean
  onTurnsPillClick?: () => void
  onUpgrade?: () => void
  onDifficultyChange?: (mode: DifficultyMode) => void
  sessionId?: string
  initialPacingNote?: string
  onPacingNoteChange?: (note: string | null) => void
  initialDmLength?: DmLength
  onDmLengthChange?: (length: DmLength) => void
  canEditDmLength?: boolean
  onOpenGuide?: () => void
}

/**
 * Top bar of the game board: sidebar/menu toggles, the always-visible HP bar,
 * combat + level badges, and the save-&-exit control. Presentational — the
 * GameBoard container owns all state and handlers.
 */
export function GameHeader({
  sessionName,
  currentPlayer,
  hpPercent,
  leftSidebarOpen,
  mobileDrawerOpen,
  isExiting,
  onOpenSidebar,
  onOpenMobileDrawer,
  onSaveAndExit,
  onMatureChange,
  matureCraft,
  onCraftChange,
  onFadeToBlack,
  turnsLabel,
  turnsExhausted,
  onTurnsPillClick,
  onUpgrade,
  onDifficultyChange,
  sessionId,
  initialPacingNote,
  onPacingNoteChange,
  initialDmLength,
  onDmLengthChange,
  canEditDmLength,
  onOpenGuide,
}: GameHeaderProps) {
  const interactive = useSyncExternalStore(subscribe, ready, starting)
  return (
    <header
      className={cn(
        play.masthead,
        "flex flex-col px-2 sm:px-4 pt-1 pb-2 shrink-0 min-w-0 safe-area-inset-x safe-area-top",
      )}
    >
      <div className="flex items-center gap-1 min-w-0 w-full">
        {!leftSidebarOpen && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onOpenSidebar}
            className="hidden md:flex min-h-11 min-w-11 size-11 md:min-h-8 md:min-w-8 md:size-8 shrink-0"
            aria-label="Open sidebar"
          >
            <Menu className="size-4" />
          </Button>
        )}
        <div className="relative shrink-0 md:hidden">
          <button
            type="button"
            disabled={!interactive}
            aria-haspopup="dialog"
            aria-expanded={mobileDrawerOpen}
            onClick={onOpenMobileDrawer}
            className="flex min-h-11 min-w-11 items-center pl-1 pr-12 sm:justify-center sm:pr-1 rounded-full focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
            aria-label="Open menu — character, quests, and tools"
          >
            <Menu aria-hidden className="size-5" />
          </button>
          <div aria-hidden className="pointer-events-none absolute right-1 top-1 sm:hidden">
            <HeroPortrait player={currentPlayer} size={36} />
          </div>
        </div>
        <HeroPortrait player={currentPlayer} size={32} className="hidden sm:block shrink-0" />

        <div
          className="flex flex-col items-start gap-1 flex-1 min-w-0 sm:px-2"
          role="meter"
          aria-label="Hit points"
          aria-valuemin={0}
          aria-valuemax={Math.max(1, currentPlayer.max_hit_points)}
          aria-valuenow={Math.max(
            0,
            Math.min(currentPlayer.max_hit_points, currentPlayer.hit_points),
          )}
        >
          <span
            aria-hidden
            className="text-xs text-muted-foreground tabular-nums break-words max-w-full"
          >
            {currentPlayer.hit_points} / {currentPlayer.max_hit_points} HP
          </span>
          <div className="w-full max-w-60 h-1.5 bg-muted rounded-full overflow-hidden min-w-0">
            <div
              className={cn(
                "h-full rounded-full motion-safe:transition-[width] duration-500",
                hpPercent > 50
                  ? "bg-[#82cdbc]"
                  : hpPercent > 25
                    ? "bg-primary"
                    : "bg-destructive/90",
              )}
              style={{ width: `${Math.max(0, Math.min(100, hpPercent))}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {turnsLabel && onTurnsPillClick && (
            <button
              type="button"
              onClick={onTurnsPillClick}
              className={cn(
                "hidden sm:inline-flex items-center gap-1 rounded-md border px-2 py-2 text-xs font-medium transition-colors",
                turnsExhausted
                  ? "border-amber-500/50 bg-amber-500/10 text-amber-200"
                  : "border-primary/25 bg-primary/5 text-muted-foreground hover:text-primary",
              )}
            >
              <Flame className="size-3 text-primary" />
              {turnsLabel}
            </button>
          )}
          {onOpenGuide ? (
            <button
              type="button"
              aria-label="Guide"
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center text-base font-display text-muted-foreground hover:text-primary"
              onClick={onOpenGuide}
            >
              <CircleHelp aria-hidden className="size-[18px]" />
            </button>
          ) : null}
          {onMatureChange && (
            <GameSettingsPanel
              onMatureChange={onMatureChange}
              craft={matureCraft}
              onCraftChange={onCraftChange}
              onFadeToBlack={onFadeToBlack}
              onUpgrade={onUpgrade}
              onDifficultyChange={onDifficultyChange}
              sessionId={sessionId}
              initialPacingNote={initialPacingNote}
              onPacingNoteChange={onPacingNoteChange}
              initialDmLength={initialDmLength}
              onDmLengthChange={onDmLengthChange}
              canEditDmLength={canEditDmLength}
            />
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={onSaveAndExit}
            disabled={isExiting}
            className="min-h-11 min-w-11 size-11 text-muted-foreground active:text-primary"
            aria-label="Save and exit to lobby"
            title="Save and exit to lobby"
          >
            {isExiting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <DoorOpen className="size-4" />
            )}
          </Button>
        </div>
      </div>
      <h1
        className={cn(
          play.title,
          "font-display text-base md:text-xl tracking-tight text-foreground break-words min-w-0",
        )}
      >
        {sessionName || "Eldoria"}
      </h1>
    </header>
  )
}
