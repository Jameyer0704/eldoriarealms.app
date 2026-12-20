"use client"

import { Footprints, Hourglass, MoveRight, Sparkles, Swords, Undo2 } from "lucide-react"
import styles from "./combat.module.css"

const actions = [
  ["attack", "Attack", Swords],
  ["cast", "Cantrip", Sparkles],
  ["move", "Approach", Footprints],
  ["dash", "Dash", MoveRight],
  ["end_turn", "End turn", Hourglass],
  ["withdraw", "Withdraw", Undo2],
] as const

export type CombatDockAction = (typeof actions)[number][0]

export interface CombatActionDockProps {
  disabled: boolean
  enabled: Partial<Record<CombatDockAction, boolean>>
  onAction: (action: CombatDockAction) => void
}

export function CombatActionDock({ disabled, enabled, onAction }: CombatActionDockProps) {
  return (
    <nav className={styles.dock} aria-label="Combat actions" data-testid="combat-action-dock">
      {actions.map(
        ([id, label, Icon]) =>
          enabled[id] !== undefined && (
            <button
              key={id}
              type="button"
              className={styles.dockBtn}
              disabled={disabled || !enabled[id]}
              onClick={() => onAction(id)}
            >
              <Icon aria-hidden size={16} />
              {label}
            </button>
          ),
      )}
    </nav>
  )
}
