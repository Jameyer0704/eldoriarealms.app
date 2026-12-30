"use client"

import { BossEncounterCard } from "@/components/bosses/boss-encounter-card"
import {
  bossPhaseDef,
  normalizeTelegraphDuration,
  phaseFromHp,
  type BossDef,
  type PlayerStance,
} from "@/lib/game/bosses"
import styles from "./combat.module.css"

export interface ExploreBossArenaProps {
  boss: BossDef
  hpCurrent: number
  reducedMotion?: boolean
  stanceChance?: (stance: PlayerStance) => number | undefined
  onStance?: (stance: PlayerStance) => void
}

export function ExploreBossArena({
  boss,
  hpCurrent,
  reducedMotion = false,
  stanceChance,
  onStance,
}: ExploreBossArenaProps) {
  const phase = phaseFromHp(hpCurrent, boss.hpMax, boss.phaseMode)
  const phaseDef = bossPhaseDef(boss, phase)
  const telegraph = phaseDef?.telegraph
    ? { ...phaseDef.telegraph, durationMs: normalizeTelegraphDuration(phaseDef.telegraph.durationMs) }
    : null

  return (
    <div className={styles.bossBand} data-testid="explore-boss-arena">
      <BossEncounterCard
        boss={boss}
        hpCurrent={hpCurrent}
        telegraph={telegraph}
        reducedMotion={reducedMotion}
        stanceChance={stanceChance}
        onStance={onStance}
      />
    </div>
  )
}