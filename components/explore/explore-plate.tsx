"use client"

import Image from "next/image"
import { useState } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import type { ExploreScene } from "@/lib/game/explore/schema"
import {
  EXPLORE_LAYER_PARALLAX,
  exploreLayerSrc,
  explorePlateTime,
  wrenExploreKeyToLayerStem,
  type ExploreLayerSlot,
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
  const bucket = normalizeTimeOfDay(timeOfDay)
  const plateTime = explorePlateTime(bucket)

  const skyWren = scene.layers.background ? layerKeyForTime(scene.layers.background, bucket) : undefined
  const midWren = layerKeyForTime(scene.layers.midground, bucket)
  const fgWren = scene.layers.foregroundByTime?.[plateTime] ?? scene.layers.foreground
  const midStem = wrenExploreKeyToLayerStem(midWren ?? `location-harbor-docks-${plateTime}`, "mid", plateTime)
  const [settled, setSettled] = useState<string>()
  const layers: { slot: ExploreLayerSlot; stem: string }[] = []
  if (skyWren) layers.push({ slot: "sky", stem: wrenExploreKeyToLayerStem(skyWren, "sky", plateTime) })
  layers.push({ slot: "mid", stem: midStem })
  if (fgWren) layers.push({ slot: "fg", stem: wrenExploreKeyToLayerStem(fgWren, "fg", plateTime) })

  const lighting = scene.lighting?.[bucket === "dawn" || bucket === "morning" || bucket === "afternoon" ? "morning" : bucket]

  return (
    <div className={cn(styles.plateStack, className)}>
      {settled !== midStem && (
        <Skeleton role="status" aria-label="Loading scene" className={cn(styles.sceneSkeleton, "motion-reduce:animate-none")} />
      )}
      {layers.map(({ slot, stem }) => (
        <picture
          key={stem}
          className={cn(styles.plateLayer, slot === "fg" ? styles.foregroundLayer : null)}
          style={{ transform: layerTransform(slot, parallax, reducedMotion) }}
          data-layer={slot}
        >
          <source media="(max-width: 767px)" srcSet={exploreLayerSrc(stem, true)} />
          <Image
            src={exploreLayerSrc(stem, mobileLayers)}
            alt=""
            width={1280}
            height={720}
            unoptimized
            loading="eager"
            fetchPriority={slot === "mid" ? "high" : "auto"}
            className={styles.plateImage}
            onLoad={() => { if (slot === "mid") setSettled(stem) }}
            onError={() => { if (slot === "mid") setSettled(stem) }}
          />
        </picture>
      ))}
      {lighting?.tint && lighting.tint !== "none" ? (
        <div className={styles.lightingOverlay} style={{ background: lighting.tint }} data-layer="lighting" />
      ) : null}
    </div>
  )
}
