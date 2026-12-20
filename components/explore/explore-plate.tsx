"use client"

import Image from "next/image"
import { useMemo } from "react"
import type { ExploreScene } from "@/lib/game/explore/schema"
import {
  EXPLORE_LAYER_PARALLAX,
  exploreLayerSrc,
  explorePlateTime,
  wrenExploreKeyToLayerStem,
} from "@/lib/game/explore/scene-layer-paths"
import { useExploreLayerMobile } from "@/hooks/useExploreLayerMobile"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { normalizeTimeOfDay, type TimeOfDay } from "@/lib/art/eldoria-plates"
import { cn } from "@/lib/utils"
import styles from "./explore.module.css"

function layerKeyForTime(
  layers: Partial<Record<"day" | "dusk" | "night", string>>,
  time: TimeOfDay,
): string | undefined {
  if (time === "dawn" || time === "morning" || time === "afternoon") return layers.day ?? layers.dusk
  if (time === "dusk") return layers.dusk ?? layers.night ?? layers.day
  return layers.night ?? layers.dusk ?? layers.day
}

function layerTransform(
  slot: keyof typeof EXPLORE_LAYER_PARALLAX,
  offset: { x: number; y: number } | undefined,
  reducedMotion: boolean,
): string {
  const scale = reducedMotion ? 1 : 1.03
  if (!offset || reducedMotion) return `scale(${scale})`
  const factor = EXPLORE_LAYER_PARALLAX[slot]
  return `scale(${scale}) translate3d(${offset.x * factor}px, ${offset.y * factor}px, 0)`
}

export type ExplorePlateProps = {
  scene: ExploreScene
  timeOfDay?: TimeOfDay | string
  parallax?: { x: number; y: number }
  className?: string
}

export function ExplorePlate({ scene, timeOfDay = "afternoon", parallax, className }: ExplorePlateProps) {
  const mobileLayers = useExploreLayerMobile()
  const reducedMotion = useReducedMotion()
  const bucket = normalizeTimeOfDay(typeof timeOfDay === "string" ? timeOfDay : timeOfDay)
  const plateTime = explorePlateTime(bucket)

  const skyWren = scene.layers.background ? layerKeyForTime(scene.layers.background, bucket) : undefined
  const midWren = layerKeyForTime(scene.layers.midground, bucket)
  const fgWren = scene.layers.foregroundByTime?.[plateTime] ?? scene.layers.foreground

  const layers = useMemo(() => {
    const out: Array<{ slot: "sky" | "mid" | "fg"; src: string }> = []
    if (skyWren) {
      const stem = wrenExploreKeyToLayerStem(skyWren, "sky", plateTime)
      out.push({ slot: "sky", src: exploreLayerSrc(stem, mobileLayers) })
    }
    const midStem = wrenExploreKeyToLayerStem(midWren ?? `location-harbor-docks-${plateTime}`, "mid", plateTime)
    out.push({ slot: "mid", src: exploreLayerSrc(midStem, mobileLayers) })
    if (fgWren) {
      const fgStem = wrenExploreKeyToLayerStem(fgWren, "fg", plateTime)
      out.push({ slot: "fg", src: exploreLayerSrc(fgStem, mobileLayers) })
    }
    return out
  }, [fgWren, midWren, mobileLayers, plateTime, skyWren])

  const lighting = scene.lighting?.[bucket === "dawn" || bucket === "morning" || bucket === "afternoon" ? "morning" : bucket]

  return (
    <div className={cn(styles.plateStack, className)} aria-hidden>
      {layers.map(({ slot, src }) => (
        <div
          key={`${slot}-${src}`}
          className={cn(styles.plateLayer, slot === "fg" ? styles.foregroundLayer : null)}
          style={{ transform: layerTransform(slot, parallax, reducedMotion) }}
          data-layer={slot}
        >
          <Image src={src} alt="" fill sizes="100vw" className={styles.plateImage} priority={slot !== "fg"} unoptimized />
        </div>
      ))}
      {lighting?.tint && lighting.tint !== "none" ? (
        <div className={styles.lightingOverlay} style={{ background: lighting.tint }} data-layer="lighting" />
      ) : null}
    </div>
  )
}
