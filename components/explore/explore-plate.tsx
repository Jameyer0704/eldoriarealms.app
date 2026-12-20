"use client"

import Image from "next/image"
import { memo, type Ref } from "react"
import type { ExploreScene } from "@/lib/game/explore/schema"
import {
  EXPLORE_LAYER_PARALLAX,
  exploreLayerSrc,
  explorePlateTime,
  type ExploreLayerSlot,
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

export type ExplorePlateProps = {
  scene: ExploreScene
  timeOfDay?: TimeOfDay | string
  ref?: Ref<HTMLDivElement>
  className?: string
}

export const ExplorePlate = memo(function ExplorePlate({
  scene,
  timeOfDay = "afternoon",
  ref,
  className,
}: ExplorePlateProps) {
  const saveData = useExploreLayerMobile()
  const reducedMotion = useReducedMotion()
  const bucket = normalizeTimeOfDay(timeOfDay)
  const plateTime = explorePlateTime(bucket)
  const layers: Array<{ slot: ExploreLayerSlot; stem: string }> = []
  const { background, midground, foreground, foregroundByTime } = scene.layers
  const sky = background && layerKeyForTime(background, bucket)
  const mid = layerKeyForTime(midground, bucket) ?? `location-harbor-docks-${plateTime}`
  const fg = foregroundByTime?.[plateTime] ?? foreground
  if (sky) layers.push({ slot: "sky", stem: wrenExploreKeyToLayerStem(sky, "sky", plateTime) })
  layers.push({ slot: "mid", stem: wrenExploreKeyToLayerStem(mid, "mid", plateTime) })
  if (fg) layers.push({ slot: "fg", stem: wrenExploreKeyToLayerStem(fg, "fg", plateTime) })

  const lighting = scene.lighting?.[plateTime === "day" ? "morning" : plateTime]

  return (
    <div ref={ref} className={cn(styles.plateStack, className)} aria-hidden>
      {layers.map(({ slot, stem }) => {
        const factor = EXPLORE_LAYER_PARALLAX[slot]
        const transform = reducedMotion
          ? undefined
          : `scale(1.03) translate3d(calc(var(--pan-x, 0px) * ${factor}), calc(var(--pan-y, 0px) * ${factor}), 0)`
        return (
          <picture
            key={slot}
            className={cn(styles.plateLayer, slot === "fg" && styles.foregroundLayer)}
            style={{ transform }}
            data-layer={slot}
          >
            <source media={saveData ? "all" : "(max-width: 767px)"} srcSet={exploreLayerSrc(stem, true)} />
            <Image
              src={exploreLayerSrc(stem, false)}
              alt=""
              fill
              unoptimized
              draggable={false}
              className={styles.plateImage}
              loading={slot === "fg" ? "lazy" : "eager"}
              fetchPriority={slot === "mid" ? "high" : "auto"}
            />
          </picture>
        )
      })}
      {lighting?.tint && lighting.tint !== "none" ? (
        <div className={styles.lightingOverlay} style={{ background: lighting.tint }} data-layer="lighting" />
      ) : null}
    </div>
  )
})
