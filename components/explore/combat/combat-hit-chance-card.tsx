"use client"

import styles from "./combat.module.css"

export interface CombatHitChanceCardProps {
  line: string
  rollResult?: { d20: number; total: number; success: boolean; label?: string }
  reducedMotion?: boolean
}

export function CombatHitChanceCard({
  line,
  rollResult,
  reducedMotion = false,
}: CombatHitChanceCardProps) {
  return (
    <div
      className={styles.hitCard}
      data-testid="combat-hit-chance-card"
      role="status"
      aria-live={reducedMotion ? "polite" : "off"}
    >
      <div>{line}</div>
      {rollResult ? (
        <div>
          {rollResult.label ?? "Roll"} · {rollResult.d20} → {rollResult.total} (
          {rollResult.success ? "hit" : "miss"})
        </div>
      ) : null}
    </div>
  )
}
