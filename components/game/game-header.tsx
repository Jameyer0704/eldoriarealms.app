"use client"

import type { Player } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Menu, DoorOpen, Loader2, Flame } from "lucide-react"
import { cn } from "@/lib/utils"
import { GameSettingsPanel } from "@/components/hud/settings-panel"
import { HeroPortrait } from "@/components/game/hero-portrait"
import type { MatureCraft } from "@/lib/ai/content-mode"
import type { DifficultyMode } from "@/lib/game/difficulty"
import type { DmLength } from "@/lib/game/dm-length"

export interface GameHeaderProps {
  sessionName: string
  currentPlayer: Player
  hpPercent: number
  leftSidebarOpen: boolean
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
  return (
    <header className="flex items-center gap-1 px-3 py-2.5 border-b border-border/80 bg-card/60 backdrop-blur-sm shrink-0 min-w-0 overflow-hidden safe-area-inset-x safe-area-top">
      {/* Left: sidebar toggle or mobile menu */}
      <div className="flex items-center gap-1 min-w-0 flex-1">
        {/* Desktop sidebar toggle */}
        {!leftSidebarOpen && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onOpenSidebar}
            className="hidden md:flex min-h-11 min-w-11 size-11 md:min-h-8 md:min-w-8 md:size-8"
            aria-label="Open sidebar"
          >
            <Menu className="size-4" />
          </Button>
        )}
        {/* Mobile drawer toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onOpenMobileDrawer}
          className="flex md:hidden min-h-11 min-w-11 size-11 shrink-0"
          aria-label="Open menu — character, quests, and tools"
        >
          <Menu className="size-5" />
        </Button>

        <button
          type="button"
          onClick={onOpenMobileDrawer}
          className="flex sm:hidden min-h-11 min-w-11 items-center justify-center shrink-0 rounded-full"
          aria-label="Open character"
        >
          <HeroPortrait player={currentPlayer} size={36} />
        </button>
        <HeroPortrait player={currentPlayer} size={32} className="hidden sm:block" />
        <h1 className="font-display text-xs sm:text-sm font-semibold text-primary tracking-wider truncate min-w-0">
          {sessionName || "Eldoria"}
        </h1>
      </div>

      {/* Center: HP bar (compact on mobile) */}
      <div className="flex items-center gap-2 flex-1 min-w-0 max-w-[9rem] sm:max-w-48">
        <div
          className="flex-1 h-2.5 bg-muted rounded-full overflow-hidden"
          role="meter"
          aria-label="Hit points"
          aria-valuemin={0}
          aria-valuemax={Math.max(1, currentPlayer.max_hit_points)}
          aria-valuenow={Math.max(0, Math.min(currentPlayer.max_hit_points, currentPlayer.hit_points))}
        >
          <div
            className={cn(
              "h-full rounded-full transition-all duration-500",
              hpPercent > 50 ? "bg-primary/80" : hpPercent > 25 ? "bg-primary" : "bg-destructive/90",
            )}
            style={{ width: `${Math.max(0, Math.min(100, hpPercent))}%` }}
          />
        </div>
      </div>

      {/* Right: settings menu + save/exit */}
      <div className="flex items-center gap-0.5 shrink-0">
        {turnsLabel && onTurnsPillClick && (
          <button
            type="button"
            onClick={onTurnsPillClick}
            className={cn(
              "hidden sm:inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors",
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
            ?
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
          aria-label="Leave game and return to home"
        >
          {isExiting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <DoorOpen className="size-4" />
          )}
        </Button>
      </div>
    </header>
  )
}
