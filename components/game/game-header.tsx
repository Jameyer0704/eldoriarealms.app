"use client"

import Link from "next/link"
import type { Player } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Menu, Swords, DoorOpen, Loader2, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"

export interface GameHeaderProps {
  sessionName: string
  currentPlayer: Player
  hpPercent: number
  inCombat: boolean
  leftSidebarOpen: boolean
  isExiting: boolean
  onOpenSidebar: () => void
  onOpenMobileDrawer: () => void
  onSaveAndExit: () => void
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
  inCombat,
  leftSidebarOpen,
  isExiting,
  onOpenSidebar,
  onOpenMobileDrawer,
  onSaveAndExit,
}: GameHeaderProps) {
  return (
    <header className="flex items-center justify-between px-3 py-2 border-b border-border bg-card/50 shrink-0">
      {/* Left: sidebar toggle or mobile menu */}
      <div className="flex items-center gap-2">
        {/* Desktop sidebar toggle */}
        {!leftSidebarOpen && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onOpenSidebar}
            className="hidden md:flex size-8"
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
          className="flex md:hidden size-8"
          aria-label="Open character panel"
        >
          <Menu className="size-4" />
        </Button>

        <h1 className="font-display text-sm font-semibold text-primary tracking-wider hidden sm:block">
          {sessionName || "Eldoria"}
        </h1>
      </div>

      {/* Center: HP bar (always visible) */}
      <div className="flex items-center gap-2 flex-1 max-w-48 mx-3">
        <span className="text-[10px] text-muted-foreground whitespace-nowrap">
          {currentPlayer.hit_points}/{currentPlayer.max_hit_points} HP
        </span>
        <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-500",
              hpPercent > 50
                ? "bg-accent"
                : hpPercent > 25
                  ? "bg-primary"
                  : "bg-destructive animate-pulse",
            )}
            style={{ width: `${Math.max(0, Math.min(100, hpPercent))}%` }}
          />
        </div>
      </div>

      {/* Right: combat badge + level + save/exit */}
      <div className="flex items-center gap-2">
        {inCombat && (
          <Badge variant="destructive" className="text-[10px] animate-pulse hidden sm:flex">
            <Swords className="size-3 mr-1" />
            Combat
          </Badge>
        )}
        <Badge variant="outline" className="text-[10px] hidden sm:flex max-w-28 truncate">
          Lv {currentPlayer.level} · {currentPlayer.character_class}
        </Badge>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="h-8 px-2 text-xs text-primary hover:text-primary"
        >
          <Link href="/pricing">
            <Sparkles className="size-3.5 sm:mr-1.5" />
            <span className="hidden sm:inline">Upgrade</span>
          </Link>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onSaveAndExit}
          disabled={isExiting}
          className="h-8 px-2 text-xs text-muted-foreground hover:text-primary"
          aria-label="Save and exit to lobby"
        >
          {isExiting ? (
            <Loader2 className="size-3.5 animate-spin sm:mr-1.5" />
          ) : (
            <DoorOpen className="size-3.5 sm:mr-1.5" />
          )}
          <span className="hidden sm:inline">Save &amp; Exit</span>
        </Button>
      </div>
    </header>
  )
}
