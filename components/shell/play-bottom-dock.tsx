"use client"

import {
  BookOpen,
  Heart,
  Map,
  MoreHorizontal,
  Package,
  type LucideIcon,
} from "lucide-react"
import type { ReactNode } from "react"
import styles from "./shell.module.css"
import { cn } from "@/lib/utils"

export type PlayDockTab = "map" | "satchel" | "journal" | "bonds" | "more"

const DOCK_ITEMS: { id: PlayDockTab; label: string; icon: LucideIcon }[] = [
  { id: "map", label: "Map", icon: Map },
  { id: "satchel", label: "Satchel", icon: Package },
  { id: "journal", label: "Journal", icon: BookOpen },
  { id: "bonds", label: "Bonds", icon: Heart },
  { id: "more", label: "More", icon: MoreHorizontal },
]

export function PlayBottomDock({
  active,
  onTab,
  storySlot,
  onSend,
  sendDisabled,
  placeholder = "What do you do?",
}: {
  active: PlayDockTab
  onTab: (tab: PlayDockTab) => void
  storySlot?: ReactNode
  onSend?: () => void
  sendDisabled?: boolean
  placeholder?: string
}) {
  return (
    <div className={styles.dockWrap} data-testid="play-bottom-dock">
      {storySlot ?? (
        <div className={styles.storyRow}>
          <input
            className={styles.storyInput}
            type="text"
            placeholder={placeholder}
            aria-label="Story action"
            readOnly
          />
          <button
            type="button"
            className={styles.sendBtn}
            onClick={onSend}
            disabled={sendDisabled}
            aria-label="Send"
          >
            Send
          </button>
        </div>
      )}
      <nav className={styles.dockNav} aria-label="Play navigation">
        {DOCK_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = active === id
          return (
            <button
              key={id}
              type="button"
              className={cn(styles.dockItem, isActive && styles.dockItemActive)}
              onClick={() => onTab(id)}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon size={24} aria-hidden />
              <span>{label}</span>
              <span className={styles.dockDot} aria-hidden />
            </button>
          )
        })}
      </nav>
    </div>
  )
}