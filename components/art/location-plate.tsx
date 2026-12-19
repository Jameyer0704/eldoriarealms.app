"use client"

import Image from "next/image"
import { useEffect, useMemo, useState } from "react"
import {
  eldoriaLocationPlatePath,
  normalizeTimeOfDay,
  type TimeOfDay,
} from "@/lib/art/eldoria-plates"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { cn } from "@/lib/utils"
import styles from "./plates.module.css"

export type LocationPlateProps = {
  locationId?: string
  timeOfDay?: TimeOfDay | string
  src?: string
  alt?: string
  className?: string
  priority?: boolean
}

export function LocationPlate({
  locationId,
  timeOfDay = "afternoon",
  src,
  alt = "",
  className,
  priority,
}: LocationPlateProps) {
  const reducedMotion = useReducedMotion()
  const activeSrc = useMemo(() => {
    if (src) return src
    if (!locationId) return undefined
    const bucket = typeof timeOfDay === "string" ? normalizeTimeOfDay(timeOfDay) : timeOfDay
    return eldoriaLocationPlatePath(locationId, bucket)
  }, [src, locationId, timeOfDay])

  const [layers, setLayers] = useState<{ current: string; previous?: string } | undefined>(
    activeSrc ? { current: activeSrc } : undefined,
  )

  useEffect(() => {
    if (!activeSrc) {
      setLayers(undefined)
      return
    }
    setLayers((prev) => {
      if (!prev || prev.current === activeSrc) return { current: activeSrc }
      if (reducedMotion) return { current: activeSrc }
      return { current: activeSrc, previous: prev.current }
    })
  }, [activeSrc, reducedMotion])

  useEffect(() => {
    if (!layers?.previous || reducedMotion) return
    const timer = window.setTimeout(() => {
      setLayers((prev) => (prev ? { current: prev.current } : prev))
    }, 720)
    return () => window.clearTimeout(timer)
  }, [layers?.previous, reducedMotion])

  if (!layers?.current) {
    return <div className={cn(styles.locationPlate, className)} aria-hidden />
  }

  return (
    <div className={cn(styles.locationPlate, className)}>
      {layers.previous && !reducedMotion ? (
        <PlateLayer
          key={layers.previous}
          src={layers.previous}
          alt=""
          visible={false}
          priority={false}
        />
      ) : null}
      <PlateLayer
        key={layers.current}
        src={layers.current}
        alt={alt}
        visible
        priority={priority}
        active
      />
    </div>
  )
}

function PlateLayer({
  src,
  alt,
  visible,
  priority,
  active,
}: {
  src: string
  alt: string
  visible: boolean
  priority?: boolean
  active?: boolean
}) {
  return (
    <div
      className={cn(
        styles.locationLayer,
        active && styles.locationActive,
        visible ? styles.locationFadeInVisible : styles.locationFadeOutHidden,
        visible ? styles.locationFadeIn : styles.locationFadeOut,
      )}
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(max-width: 768px) 100vw, 720px"
        className={styles.locationImage}
        priority={priority}
        unoptimized
      />
    </div>
  )
}