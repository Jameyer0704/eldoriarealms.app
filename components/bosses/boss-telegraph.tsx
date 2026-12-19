"use client"

import type { CSSProperties } from "react"
import type { BossTelegraph } from "@/lib/game/bosses"
import {
  normalizeTelegraphDuration,
  telegraphShapeIcon,
} from "@/lib/game/bosses"
import styles from "./boss-telegraph.module.css"

export interface BossTelegraphOverlayProps {
  telegraph: BossTelegraph
  /** 0–1 progress through the telegraph window. */
  progress?: number
  reducedMotion?: boolean
}

export function BossTelegraphOverlay({
  telegraph,
  progress = 0,
  reducedMotion = false,
}: BossTelegraphOverlayProps) {
  const duration = normalizeTelegraphDuration(telegraph.durationMs)
  const icon = telegraphShapeIcon(telegraph.shape)
  const dashOffset = Math.max(0, 1 - progress)

  return (
    <div
      className={`${styles.overlay} ${reducedMotion ? styles.static : styles.animated}`}
      data-testid="boss-telegraph"
      role="status"
      aria-live="polite"
      aria-label={telegraph.label}
      style={
        reducedMotion
          ? undefined
          : ({ ["--el-dur-telegraph" as string]: `${duration}ms` } as CSSProperties)
      }
    >
      <div
        className={styles.ring}
        style={{ strokeDashoffset: `${dashOffset * 100}%` }}
      >
        <span className={styles.icon} aria-hidden>
          {icon}
        </span>
      </div>
      <p className={styles.label}>{telegraph.label}</p>
      <p className={styles.windup}>{telegraph.windup}</p>
    </div>
  )
}