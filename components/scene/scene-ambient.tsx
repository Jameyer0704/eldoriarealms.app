"use client"

import type { AmbientPresetId } from "@/components/scene/scene-types"
import styles from "@/components/scene/scene-stage.module.css"
import { cn } from "@/lib/utils"
import { useMemo } from "react"

const PARTICLE_COUNT = 10

function ParticleField({ className }: { className: string }) {
  const seeds = useMemo(
    () =>
      Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
        left: `${8 + (i * 17) % 84}%`,
        delay: `${(i * 0.7) % 5}s`,
        duration: `${7 + (i % 5)}s`,
      })),
    [],
  )
  return (
    <div className={cn(styles.ambientRoot, className)} aria-hidden>
      {seeds.map((seed, i) => (
        <span
          key={i}
          style={{
            left: seed.left,
            animationDelay: seed.delay,
            animationDuration: seed.duration,
          }}
        />
      ))}
    </div>
  )
}

export function SceneAmbientLayer({ preset }: { preset: AmbientPresetId }) {
  if (preset === "none") return null
  switch (preset) {
    case "water-shimmer":
      return <div className={cn(styles.ambientRoot, styles.waterShimmer)} aria-hidden />
    case "fog-low":
      return <div className={cn(styles.ambientRoot, styles.fogLow)} aria-hidden />
    case "lantern-flicker":
    case "candle-flicker":
      return <div className={cn(styles.ambientRoot, styles.flicker)} aria-hidden />
    case "light-shafts":
      return <div className={cn(styles.ambientRoot, styles.lightShafts)} aria-hidden />
    case "dust-motes":
      return <ParticleField className={styles.dustMotes} />
    case "petals-falling":
      return <ParticleField className={styles.petals} />
    case "fireflies":
      return <ParticleField className={styles.fireflies} />
    case "star-twinkle":
      return <div className={cn(styles.ambientRoot, styles.starTwinkle)} aria-hidden />
    case "banner-sway":
      return <div className={cn(styles.ambientRoot, styles.bannerSway)} aria-hidden />
    default:
      return null
  }
}