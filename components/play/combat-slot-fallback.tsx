"use client"

import { CombatActionBar } from "@/components/hud/combat-action-bar"
import { CombatPanel } from "@/components/hud/combat-panel"
import type { Enemy } from "@/lib/types"
import styles from "./play.module.css"

/** Temporary combat slot. WS-7 can replace this fallback without changing GameBoard. */
export function CombatSlotFallback({
  enemies,
  inCombat,
  disabled,
  onAction,
}: {
  enemies: Enemy[]
  inCombat: boolean
  disabled?: boolean
  onAction: (action: string) => void
}) {
  if (!inCombat || enemies.length === 0) return null
  return (
    <div className={styles.combatBar} data-testid="combat-slot-fallback">
      <CombatPanel enemies={enemies} isInCombat={inCombat} />
      <CombatActionBar onAction={onAction} disabled={disabled} />
    </div>
  )
}
