"use client"

import type { StagePlateResolution } from "@/lib/art/stage-plates"
import { RainCanvas } from "@/components/stage/rain-canvas"
import styles from "./scene-stage.module.css"
import { cn } from "@/lib/utils"

export function Atmosphere({
  plate,
  reducedMotion,
  paused,
}: {
  plate: StagePlateResolution
  reducedMotion: boolean
  paused: boolean
}) {
  const animate = !reducedMotion && !paused
  return (
    <div className={styles.atmosphere} aria-hidden>
      {plate.dawnGrade ? <div className={cn(styles.grade, styles.gradeDawn)} /> : null}
      {plate.duskGrade ? <div className={cn(styles.grade, styles.gradeDusk)} /> : null}
      {plate.variant === "dusk" && !plate.duskGrade ? (
        <div className={cn(styles.grade, styles.gradeDuskSoft)} />
      ) : null}
      {plate.variant === "night" ? <div className={cn(styles.grade, styles.gradeNight)} /> : null}
      {plate.nightGrade ? <div className={cn(styles.grade, styles.gradeRainNight)} /> : null}
      {plate.rain ? <div className={cn(styles.grade, styles.gradeRain)} /> : null}
      {plate.lantern ? (
        <div className={cn(styles.lanternGlow, animate && styles.lanternFlicker)} />
      ) : null}
      {plate.water ? (
        <div className={cn(styles.waterShimmer, animate && styles.waterShimmerLive)} />
      ) : null}
      {plate.rain && reducedMotion ? <div className={styles.rainStill} /> : null}
      <RainCanvas active={plate.rain && !reducedMotion} paused={paused} />
      <div className={styles.vignette} />
    </div>
  )
}
