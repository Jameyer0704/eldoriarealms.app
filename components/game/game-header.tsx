"use client"

import { useHydrated } from "@/hooks/use-hydrated"
import type { Player } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Menu, DoorOpen, Loader2, CircleHelp, Map, BookOpen } from "lucide-react"
import { openPlayChromeNav } from "@/lib/game/play-chrome-nav"
import { cn } from "@/lib/utils"
import play from "./play.module.css"
import { TurnsPill } from "@/components/billing/turns-pill"
import { GameSettingsPanel } from "@/components/hud/settings-panel"
import { HeroPortrait } from "@/components/game/hero-portrait"
import type { MatureCraft } from "@/lib/ai/content-mode"
import type { DifficultyMode } from "@/lib/game/difficulty"
import type { DmLength } from "@/lib/game/dm-length"
import { formatGoldLabel } from "@/lib/game/gold-label"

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
  onOpenMap?: () => void
  onOpenQuests?: () => void
  placeName?: string
  gold?: number
  sceneView?: "explore" | "read" | null
  onSceneView?: (mode: "explore" | "read") => void
  onOpenSatchel?: () => void
  onOpenBonds?: () => void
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
  onOpenMap,
  onOpenQuests,
  placeName,
  gold,
  sceneView = null,
  onSceneView,
  onOpenSatchel,
  onOpenBonds,
}: GameHeaderProps) {
  const interactive = useHydrated()
  return (
    <header
      className={cn(
        play.masthead,
        play.mastheadBar,
        "px-2 sm:px-4 pt-1 pb-1 md:pb-2 shrink-0 min-w-0",
      )}
    >
      <div className={cn(play.mastheadStatus, "flex items-center gap-1 min-w-0")}>
        {!leftSidebarOpen && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onOpenSidebar}
            className="hidden md:flex min-h-11 min-w-11 size-11 shrink-0"
            aria-label="Open sidebar"
          >
            <Menu className="size-4" />
          </Button>
        )}
        <button
          type="button"
          className="md:hidden shrink-0 min-h-11 min-w-11 inline-flex items-center justify-center"
          aria-label="Hero"
          onClick={onOpenMobileDrawer}
        >
          <HeroPortrait player={currentPlayer} size={36} />
        </button>
        <HeroPortrait player={currentPlayer} size={32} className="hidden md:block shrink-0" />

        <div
          className="flex flex-col items-start gap-1 min-w-0 md:flex-1 sm:px-2"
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
            className={cn(play.mastheadHp, "hidden md:inline text-xs tabular-nums text-[#7FD1C8]")}
          >
            {currentPlayer.hit_points} / {currentPlayer.max_hit_points} HP
            {typeof gold === "number" ? ` · ${formatGoldLabel(gold)}` : ""}
          </span>
          <div className="hidden md:block w-16 md:w-full max-w-60 h-1.5 bg-muted rounded-full overflow-hidden min-w-0">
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
      </div>
      <h1
        className={cn(
          play.title,
          play.mastheadTitle,
          "hidden md:block min-w-0 font-display text-sm tracking-tight text-foreground break-words md:w-full md:text-xl",
        )}
      >
        {sessionName || "Adventure"}
      </h1>
      <div className={cn(play.mastheadActions, "flex items-center gap-0.5 shrink-0")}>
        <button
          type="button"
          aria-label="Map"
          className="hidden md:inline-flex min-h-11 min-w-11 shrink-0 flex-col items-center justify-center gap-0.5 px-1.5 text-[10px] font-medium text-muted-foreground hover:text-primary sm:flex-row sm:gap-1.5 sm:text-xs"
          onClick={() => (onOpenMap ? onOpenMap() : openPlayChromeNav("map"))}
        >
          <span className="inline-flex size-11 items-center justify-center rounded-xl sm:size-9">
            <Map className="size-5 shrink-0 sm:size-4" aria-hidden />
          </span>
          <span className="leading-none">Map</span>
        </button>
        <button
          type="button"
          aria-label="Journal"
          className="hidden md:inline-flex min-h-11 min-w-11 shrink-0 flex-col items-center justify-center gap-0.5 px-1.5 text-[10px] font-medium text-muted-foreground hover:text-primary sm:flex-row sm:gap-1.5 sm:text-xs"
          onClick={() => (onOpenQuests ? onOpenQuests() : openPlayChromeNav("quests"))}
        >
          <span className="inline-flex size-11 items-center justify-center rounded-xl sm:size-9">
            <BookOpen className="size-5 shrink-0 sm:size-4" aria-hidden />
          </span>
          <span className="leading-none">Journal</span>
        </button>
        {sceneView && onSceneView ? (
          <div className="inline-flex h-[52px] shrink-0 items-center rounded-full border border-[#6F7E93] bg-[#0E1420] p-1" role="tablist" aria-label="Scene view">
            <button
              type="button"
              role="tab"
              aria-selected={sceneView === "explore"}
              className={cn(
                "min-h-11 min-w-11 rounded-full px-2.5 text-sm font-semibold",
                sceneView === "explore" ? "bg-[#F2BE72] text-[#1A1208]" : "bg-[#26324A] text-[#F6ECDC]",
              )}
              onClick={() => onSceneView("explore")}
            >
              Explore
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sceneView === "read"}
              className={cn(
                "min-h-11 min-w-11 rounded-full px-2.5 text-sm font-semibold",
                sceneView === "read" ? "bg-[#F2BE72] text-[#1A1208]" : "bg-[#26324A] text-[#F6ECDC]",
              )}
              onClick={() => onSceneView("read")}
            >
              Read
            </button>
          </div>
        ) : null}
        {onOpenSatchel ? (
          <button
            type="button"
            aria-label="Satchel"
            className="hidden md:inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl px-3 text-xs font-medium bg-[#26324A] text-[#F6ECDC]"
            onClick={onOpenSatchel}
          >
            Satchel
          </button>
        ) : null}
        {onOpenBonds ? (
          <button
            type="button"
            aria-label="Bonds"
            title="Bonds show how companions feel about you."
            className="hidden md:inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl px-3 text-xs font-medium text-muted-foreground hover:text-primary"
            onClick={onOpenBonds}
          >
            Bonds
          </button>
        ) : null}
        {turnsLabel && onTurnsPillClick && (
          <TurnsPill label={turnsLabel} exhausted={turnsExhausted} onClick={onTurnsPillClick} />
        )}
        {onOpenGuide ? (
          <button
            type="button"
            aria-label="Guide"
            className="hidden md:inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center text-base font-display text-muted-foreground hover:text-primary"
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
      <div className={cn(play.mastheadPlace, "md:hidden flex items-baseline justify-between gap-2")}>
        {placeName ? (
          <span className="min-w-0 text-sm font-display text-[#F2BE72]">{placeName}</span>
        ) : <span />}
        <span aria-hidden className="shrink-0 text-xs tabular-nums text-[#7FD1C8]">
          {currentPlayer.hit_points}/{currentPlayer.max_hit_points} HP
          {typeof gold === "number" ? ` · ${formatGoldLabel(gold)}` : ""}
        </span>
      </div>
    </header>
  )
}
