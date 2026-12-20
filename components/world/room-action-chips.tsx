"use client"

import tokens from "@/components/world/world-tokens.module.css"
import styles from "@/components/world/room-chrome.module.css"
import { cn } from "@/lib/utils"

export type RoomActionChip = {
  id: string
  label: string
}

export type RoomActionChipsProps = {
  actions: RoomActionChip[]
  disabled?: boolean
  onAction?: (id: string) => void
  className?: string
}

export function RoomActionChips({
  actions,
  disabled = false,
  onAction,
  className,
}: RoomActionChipsProps) {
  if (actions.length === 0) return null
  return (
    <section className={cn(tokens.shell, styles.chipSection, className)} aria-label="Here you can">
      <h3 className={styles.chipHeading}>Here you can</h3>
      <div className={styles.chipRow}>
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            className={styles.actionChip}
            disabled={disabled}
            onClick={() => onAction?.(action.id)}
          >
            {action.label.slice(0, 32)}
          </button>
        ))}
      </div>
    </section>
  )
}