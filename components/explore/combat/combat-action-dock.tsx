"use client"

import { navigateButtons } from "@/components/game/command-form"
import Image from "next/image"
import { EXPLORE_COMBAT_COPY } from "@/lib/game/explore/combat-copy"
import styles from "./combat.module.css"

export type CombatDockAction = "attack" | "move" | "cast" | "item" | "dash" | "talk" | "end_turn"

export interface CombatActionDockProps {
  disabled?: boolean
  unavailable?: CombatDockAction[]
  onAction?: (action: CombatDockAction) => void
}

export const COMBAT_ACTIONS: {
  id: CombatDockAction
  label: string
  icon?: string
}[] = [
  { id: "attack", label: EXPLORE_COMBAT_COPY.attack },
  { id: "cast", label: EXPLORE_COMBAT_COPY.cast },
  { id: "item", label: EXPLORE_COMBAT_COPY.item },
  { id: "move", label: "Move" },
  { id: "dash", label: EXPLORE_COMBAT_COPY.dash, icon: "/images/eldoria/cartoon/explore/icons/icon-action-move.webp" },
  { id: "talk", label: EXPLORE_COMBAT_COPY.talk },
  {
    id: "end_turn",
    label: EXPLORE_COMBAT_COPY.endTurn,
    icon: "/images/eldoria/cartoon/explore/icons/icon-action-end-turn.webp",
  },
]

export function CombatActionDock({ disabled, unavailable, onAction }: CombatActionDockProps) {
  return (
    <div role="group" onKeyDown={event => navigateButtons(event)} className={styles.dock} aria-label="Combat actions" data-testid="combat-action-dock">
      {COMBAT_ACTIONS.map((a) => (
        <button
          key={a.id}
          type="button"
          className={styles.dockBtn}
          disabled={disabled || unavailable?.includes(a.id)}
          onClick={() => onAction?.(a.id)}
        >
          {a.icon ? (
            <Image src={a.icon} alt="" width={28} height={28} unoptimized className={styles.dockIcon} />
          ) : null}
          <span>{a.label}</span>
        </button>
      ))}
    </div>
  )
}