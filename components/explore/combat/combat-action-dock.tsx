"use client"

import Image from "next/image"
import { EXPLORE_COMBAT_COPY } from "@/lib/game/explore/combat-copy"
import styles from "./combat.module.css"

export type CombatDockAction = "attack" | "cast" | "item" | "dash" | "talk" | "end_turn"

export interface CombatActionDockProps {
  disabled?: boolean
  onAction?: (action: CombatDockAction) => void
}

const ACTIONS: {
  id: CombatDockAction
  label: string
  icon?: string
}[] = [
  { id: "attack", label: EXPLORE_COMBAT_COPY.attack },
  { id: "cast", label: EXPLORE_COMBAT_COPY.cast },
  { id: "item", label: EXPLORE_COMBAT_COPY.item },
  { id: "dash", label: EXPLORE_COMBAT_COPY.dash, icon: "/images/eldoria/cartoon/explore/icons/icon-action-move.webp" },
  { id: "talk", label: EXPLORE_COMBAT_COPY.talk },
  {
    id: "end_turn",
    label: EXPLORE_COMBAT_COPY.endTurn,
    icon: "/images/eldoria/cartoon/explore/icons/icon-action-end-turn.webp",
  },
]

export function CombatActionDock({ disabled, onAction }: CombatActionDockProps) {
  return (
    <nav className={styles.dock} aria-label="Combat actions" data-testid="combat-action-dock">
      {ACTIONS.map((a) => (
        <button
          key={a.id}
          type="button"
          className={styles.dockBtn}
          disabled={disabled}
          onClick={() => onAction?.(a.id)}
        >
          {a.icon ? (
            <Image src={a.icon} alt="" width={28} height={28} unoptimized className={styles.dockIcon} />
          ) : null}
          <span>{a.label}</span>
        </button>
      ))}
    </nav>
  )
}