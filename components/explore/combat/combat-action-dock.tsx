"use client"

import { EXPLORE_COMBAT_COPY } from "@/lib/game/explore/combat-copy"
import styles from "./combat.module.css"

export type CombatDockAction = "attack" | "cast" | "item" | "dash" | "talk" | "end_turn"

export interface CombatActionDockProps {
  disabled?: boolean
  onAction?: (action: CombatDockAction) => void
}

const ACTIONS: { id: CombatDockAction; label: string }[] = [
  { id: "attack", label: EXPLORE_COMBAT_COPY.attack },
  { id: "cast", label: EXPLORE_COMBAT_COPY.cast },
  { id: "item", label: EXPLORE_COMBAT_COPY.item },
  { id: "dash", label: EXPLORE_COMBAT_COPY.dash },
  { id: "talk", label: EXPLORE_COMBAT_COPY.talk },
  { id: "end_turn", label: EXPLORE_COMBAT_COPY.endTurn },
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
          {a.label}
        </button>
      ))}
    </nav>
  )
}