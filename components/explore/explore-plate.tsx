"use client"

import Image from "next/image"
import { useState, type CSSProperties } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import type { ExploreScene } from "@/lib/game/explore/schema"
import {
  EXPLORE_LAYER_PARALLAX,
  explorePlateTime,
  exploreSceneLayers,
} from "@/lib/game/explore/scene-layer-paths"
import { useExploreLayerMobile } from "@/hooks/useExploreLayerMobile"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { normalizeTimeOfDay, type TimeOfDay } from "@/lib/art/eldoria-plates"
import { cn } from "@/lib/utils"
import styles from "./explore.module.css"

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

export function ExplorePlate({
  scene,
  timeOfDay = "afternoon",
  parallax,
  className,
}: ExplorePlateProps) {
  const saveData = useExploreLayerMobile()
  const reducedMotion = useReducedMotion()
  const bucket = normalizeTimeOfDay(timeOfDay)
  const plateTime = explorePlateTime(bucket)
  const layers = exploreSceneLayers(scene, plateTime, saveData)
  const mobileLayers = exploreSceneLayers(scene, plateTime, true)
  const midLayer = layers.find((layer) => layer.slot === "mid")
  const [settled, setSettled] = useState<string>()
  const lighting =
    scene.lighting?.[
      bucket === "dawn" || bucket === "morning" || bucket === "afternoon" ? "morning" : bucket
    ]
  const panStyle = {
    ["--pan-x" as string]: `${parallax?.x ?? 0}px`,
    ["--pan-y" as string]: `${parallax?.y ?? 0}px`,
  } as CSSProperties

  return (
    <div className={cn(styles.plateStack, className)} style={panStyle}>
      {midLayer && settled !== midLayer.src && (
        <Skeleton
          role="status"
          aria-label="Loading scene"
          className={cn(styles.sceneSkeleton, "motion-reduce:animate-none")}
        />
      )}
      {layers.map(({ slot, src }) => {
        const mobileSrc = mobileLayers.find((layer) => layer.slot === slot)?.src ?? src.replace(/\.webp$/, "-mobile.webp")
        return (
          <picture
            key={slot}
            className={cn(styles.plateLayer, slot === "fg" ? styles.foregroundLayer : null)}
            style={{ transform: layerTransform(slot, parallax, reducedMotion) }}
            data-layer={slot}
          >
            <source
              media={saveData ? "all" : "(max-width: 767px)"}
              srcSet={mobileSrc}
            />
            <Image
              src={src}
              alt=""
              fill
              sizes="100vw"
              className={styles.plateImage}
              priority={slot !== "fg"}
              unoptimized
              onLoad={() => {
                if (slot === "mid") setSettled(src)
              }}
              onError={() => {
                if (slot === "mid") setSettled(src)
              }}
            />
          </picture>
        )
      })}
      {lighting?.tint && lighting.tint !== "none" ? (
        <div
          className={styles.lightingOverlay}
          style={{ background: lighting.tint }}
          data-layer="lighting"
        />
      ) : null}
    </div>
  )
}
