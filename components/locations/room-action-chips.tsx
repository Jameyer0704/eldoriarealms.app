"use client"

import type { RoomAction } from "@/lib/game/locations"
import styles from "./locations.module.css"

export function RoomActionChips({
  actions,
  disabled,
  onChoose,
}: {
  actions: readonly RoomAction[]
  disabled?: boolean
  onChoose: (label: string) => void
}) {
  if (!actions.length) return null
  return (
    <section aria-label="Here you can">
      <h3 className={styles.label}>Here you can</h3>
      <div className={styles.chipRow}>
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            className={styles.chip}
            disabled={disabled}
            onClick={() => onChoose(action.label)}
          >
            {action.label}
          </button>
        ))}
      </div>
    </section>
  )
}