"use client"

import { tooltipCopy, type LearnTooltipId } from "@/lib/game/content/rules-glossary"
import styles from "./onboarding.module.css"

export function RulesTooltip({
  tooltipId,
  onDismiss,
}: {
  tooltipId: LearnTooltipId
  onDismiss: () => void
}) {
  const copy = tooltipCopy(tooltipId)
  return (
    <aside
      className={styles.tooltip}
      role="status"
      aria-live="polite"
      data-testid={`learn-tooltip-${tooltipId}`}
    >
      <p className={styles.kicker}>First time</p>
      <h2 className={styles.title}>{copy.term}</h2>
      <p className={styles.body}>{copy.short}</p>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={onDismiss}>
          Got it
        </button>
      </div>
    </aside>
  )
}
