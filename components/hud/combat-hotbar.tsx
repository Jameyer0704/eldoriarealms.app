"use client"

import type { ReactNode } from "react"
import styles from "./hud.module.css"

export type CombatHotbarAction = {
  id: string
  label: string
  hint?: string
  disabled?: boolean
  icon?: ReactNode
}

function DefaultIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f5d896" strokeWidth="1.8" aria-hidden>
      <path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2" />
    </svg>
  )
}

export function CombatHotbar({
  actions,
  onSelect,
}: {
  actions: CombatHotbarAction[]
  onSelect: (id: string) => void
}) {
  return (
    <div className={styles.hotbar} data-testid="combat-hotbar">
      <div className={styles.slots} role="group" aria-label="Combat actions">
        {actions.map((action, index) => (
          <button
            key={action.id}
            type="button"
            className={`${styles.slot} ${index === 0 ? styles.slotPrimary : ""}`}
            data-testid="combat-action-card"
            disabled={action.disabled}
            onClick={() => onSelect(action.id)}
          >
            {action.icon ?? <DefaultIcon />}
            <span className={styles.slotName}>{action.label}</span>
            {action.hint ? <span className={styles.slotMeta}>{action.hint}</span> : null}
          </button>
        ))}
      </div>
    </div>
  )
}
