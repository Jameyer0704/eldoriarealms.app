"use client"

import { BossEncounterCard } from "@/components/bosses/boss-encounter-card"
import type { BossDef } from "@/lib/game/bosses"
import type { PlayerStance } from "@/lib/game/bosses"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import styles from "./board-shell.module.css"

export interface BoardBossBandProps {
  boss: BossDef
  hpCurrent?: number
  disabled?: boolean
  onStance?: (stance: PlayerStance) => void
}

export function BoardBossBand({ boss, hpCurrent, disabled, onStance }: BoardBossBandProps) {
  const reducedMotion = useReducedMotion()
  return (
    <div className={styles.bossBand} data-testid="board-boss-band">
      <BossEncounterCard
        boss={boss}
        hpCurrent={hpCurrent}
        reducedMotion={reducedMotion}
        onStance={onStance}
        disabled={disabled}
      />
    </div>
  )
}