"use client"

import { useEffect } from "react"
import { BookOpen, Heart, Map, Package, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import { registerPlayChromeMobileNav, type PlayChromeNavTarget } from "@/lib/game/play-chrome-nav"
import type { JournalTabId } from "@/components/journal/journal-tabs"
import type { DrawerTab } from "./mobile-drawer-content"
import play from "./play.module.css"

export type PlayDockAction =
  | { kind: "focus-play" }
  | { kind: "drawer"; tab: DrawerTab; journalTab?: JournalTabId }
  | { kind: "panel"; panel: "map" | "dice" | "inventory" }

export interface PlayBottomDockProps {
  activeDrawerTab?: DrawerTab | null
  drawerOpen?: boolean
  mapSheetOpen?: boolean
  isWaitingForRoll?: boolean
  disabled?: boolean
  onAction: (action: PlayDockAction) => void
}

const items: {
  id: string
  label: string
  icon: typeof Sparkles
  action: PlayDockAction
  activeWhen?: (p: PlayBottomDockProps) => boolean | undefined
  pulseWhen?: (p: PlayBottomDockProps) => boolean | undefined
}[] = [
  {
    id: "play",
    label: "Play",
    icon: Sparkles,
    action: { kind: "focus-play" },
    activeWhen: (p) => !p.drawerOpen && !p.mapSheetOpen,
  },
  {
    id: "map",
    label: "Map",
    icon: Map,
    action: { kind: "panel", panel: "map" },
    activeWhen: (p) => p.mapSheetOpen,
    pulseWhen: (p) => !!p.isWaitingForRoll,
  },
  {
    id: "satchel",
    label: "Satchel",
    icon: Package,
    action: { kind: "drawer", tab: "inventory" },
    activeWhen: (p) => p.drawerOpen && p.activeDrawerTab === "inventory",
  },
  {
    id: "journal",
    label: "Journal",
    icon: BookOpen,
    action: { kind: "drawer", tab: "story", journalTab: "quests" },
    activeWhen: (p) => p.drawerOpen && p.activeDrawerTab === "story",
  },
  {
    id: "bonds",
    label: "Bonds",
    icon: Heart,
    action: { kind: "drawer", tab: "bonds" },
    activeWhen: (p) => p.drawerOpen && p.activeDrawerTab === "bonds",
  },
]

/**
 * Persistent mobile navigation for the play screen. Replaces the header hamburger
 * as the primary way to open character, quests, bag, and map surfaces.
 */
export function PlayBottomDock(props: PlayBottomDockProps) {
  const { disabled, onAction } = props

  useEffect(() => {
    const handler = (target: PlayChromeNavTarget) => {
      if (target === "map") {
        onAction({ kind: "panel", panel: "map" })
        return
      }
      onAction({ kind: "drawer", tab: "story", journalTab: "quests" })
    }
    registerPlayChromeMobileNav(handler)
    return () => registerPlayChromeMobileNav(null)
  }, [onAction])

  return (
    <nav
      className={cn(play.bottomDock, "md:hidden")}
      aria-label="Play navigation"
      data-testid="play-bottom-dock"
    >
      {items.map((item) => {
        const Icon = item.icon
        const active = item.activeWhen?.(props)
        const pulse = item.pulseWhen?.(props)
        return (
          <button
            key={item.id}
            type="button"
            disabled={disabled}
            className={cn(
              "flex min-h-11 min-w-[3.25rem] flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-xs font-medium touch-manipulation",
              active ? "text-primary" : "text-muted-foreground",
              pulse && !active && "text-primary",
            )}
            aria-current={active ? "page" : undefined}
            title={item.id === "bonds" ? "Bonds show how companions feel about you." : undefined}
            onClick={() => {
              onAction(item.action)
            }}
          >
            <span
              className={cn(
                "inline-flex size-11 items-center justify-center rounded-xl",
                active && "bg-primary/15",
                pulse && !active && "motion-safe:animate-pulse bg-primary/10",
              )}
            >
              <Icon className="size-5 shrink-0" aria-hidden />
            </span>
            <span className="leading-none">{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}