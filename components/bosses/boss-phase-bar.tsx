"use client"

import {
  maxPhaseForMode,
  phaseProgress,
  type BossDef,
} from "@/lib/game/bosses"
import styles from "./boss-phase-bar.module.css"

export interface BossPhaseBarProps {
  boss: BossDef
  hpCurrent: number
  phase: 1 | 2 | 3
  phaseName?: string
}

export function BossPhaseBar({ boss, hpCurrent, phase, phaseName }: BossPhaseBarProps) {
  const maxPhase = maxPhaseForMode(boss.phaseMode)
  const progress = phaseProgress(hpCurrent, boss.hpMax, phase, boss.phaseMode)
  const hpPct = Math.max(0, Math.min(100, (hpCurrent / boss.hpMax) * 100))

  return (
    <div className={styles.wrap} data-testid="boss-phase-bar">
      <div className={styles.nameRow}>
        <span className={styles.name}>{boss.name}</span>
        <span className={styles.phaseLabel}>
          {phaseName ?? `Phase ${phase}`}
        </span>
      </div>
      <div className={styles.pips} aria-label={`Boss phase ${phase} of ${maxPhase}`}>
        {Array.from({ length: maxPhase }, (_, i) => (
          <span
            key={i}
            className={`${styles.pip} ${i + 1 <= phase ? styles.pipActive : ""}`}
          />
        ))}
      </div>
      <div className={styles.track} role="progressbar" aria-valuenow={hpCurrent} aria-valuemin={0} aria-valuemax={boss.hpMax}>
        <div className={styles.fill} style={{ width: `${hpPct}%` }} />
        <div className={styles.phaseSegment} style={{ width: `${progress * 100}%` }} />
      </div>
      <p className={styles.hpText}>
        {hpCurrent} / {boss.hpMax} HP · AC {boss.ac}
      </p>
    </div>
  )
}