"use client"

import styles from "./combat.module.css"

export interface CombatHitChanceCardProps {
  line: string
  rollResult?: { d20: number; total: number; success: boolean }
}

export function CombatHitChanceCard({ line, rollResult }: CombatHitChanceCardProps) {
  return (
    <div
      className={styles.hitCard}
      data-testid="combat-hit-chance-card"
      role="status"
      aria-live="polite"
    >
      <div>{line}</div>
      {rollResult ? (
        <div>
          Result: {rollResult.d20} → {rollResult.total} ({rollResult.success ? "hit" : "miss"})
        </div>
      ) : null}
    </div>
  )
}