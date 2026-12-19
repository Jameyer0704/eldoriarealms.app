"use client"

import { useState } from "react"
import type { VisibleExit } from "@/lib/game/room-actions"
import { LOCKED_EXIT_MESSAGE } from "@/lib/game/room-actions"
import styles from "./locations.module.css"

export function ExitChips({
  exits,
  waitLabel,
  disabled,
  onChoose,
}: {
  exits: readonly VisibleExit[]
  waitLabel: string
  disabled?: boolean
  onChoose: (label: string) => void
}) {
  const [lockedNote, setLockedNote] = useState<string | null>(null)
  return (
    <section aria-label="Ways out">
      <h3 className={styles.label}>Ways out</h3>
      <div className={styles.chipRow}>
        {exits.map((exit) => (
          <button
            key={exit.to + exit.label}
            type="button"
            className={`${styles.chip} ${styles.chipOutlined} ${exit.locked ? styles.chipLocked : ""}`}
            disabled={disabled}
            onClick={() => {
              if (exit.locked) {
                setLockedNote(LOCKED_EXIT_MESSAGE)
                return
              }
              setLockedNote(null)
              onChoose(`Travel to ${exit.label}`)
            }}
          >
            {exit.costLabel}
          </button>
        ))}
        <button
          type="button"
          className={`${styles.chip} ${styles.chipOutlined}`}
          disabled={disabled}
          onClick={() => onChoose(waitLabel)}
        >
          {waitLabel}
        </button>
      </div>
      {lockedNote && (
        <p className={styles.lockedNote} role="status">
          {lockedNote}
        </p>
      )}
    </section>
  )
}