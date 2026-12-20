"use client"

import Image from "next/image"
import {
  locationPlateUrl,
  parallaxLayersForLocation,
} from "@/components/world/location-assets"
import tokens from "@/components/world/world-tokens.module.css"
import styles from "@/components/world/location-parallax.module.css"
import { EXPLORE_LAYER_PARALLAX } from "@/lib/game/explore/scene-layer-paths"
import { normalizeTimeOfDay, type TimeOfDay } from "@/lib/art/eldoria-plates"
import { cn } from "@/lib/utils"
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react"

const LOCATION_MS = 420
const TIME_MS = 700
const REDUCED_MS = 160

export type LocationParallaxProps = {
  locationSlug: string
  timeOfDay?: TimeOfDay | string
  mobile?: boolean
  className?: string
  arrivalCaption?: string | null
  onArrivalEnd?: () => void
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setReduced(mq.matches)
    sync()
    mq.addEventListener("change", sync)
    return () => mq.removeEventListener("change", sync)
  }, [])
  return reduced
}

export function LocationParallax({
  locationSlug,
  timeOfDay = "dusk",
  mobile = true,
  className,
  arrivalCaption,
  onArrivalEnd,
}: LocationParallaxProps) {
  const reduced = useReducedMotion()
  const bucket = normalizeTimeOfDay(timeOfDay)
  const layers = useMemo(
    () => parallaxLayersForLocation(locationSlug, bucket, mobile),
    [locationSlug, bucket, mobile],
  )
  const fallbackPlate = locationPlateUrl(locationSlug, bucket, mobile)
  const [showArrival, setShowArrival] = useState(Boolean(arrivalCaption))

  useEffect(() => {
    if (!arrivalCaption) return
    setShowArrival(true)
    const ms = reduced ? REDUCED_MS : TIME_MS
    const t = window.setTimeout(() => {
      setShowArrival(false)
      onArrivalEnd?.()
    }, ms + 200)
    return () => window.clearTimeout(t)
  }, [arrivalCaption, locationSlug, reduced, onArrivalEnd])

  const driftStyle = (slot: keyof typeof EXPLORE_LAYER_PARALLAX): CSSProperties =>
    reduced
      ? {}
      : ({
          ["--layer-shift" as string]: `${EXPLORE_LAYER_PARALLAX[slot] * 8}px`,
        } as CSSProperties)

  return (
    <div
      className={cn(tokens.shell, styles.root, mobile && styles.mobileBand, className)}
      data-reduced={reduced || undefined}
    >
      <div className={styles.backdrop} aria-hidden>
        {layers ? (
          <>
            <LayerFrame className={styles.sky} style={driftStyle("sky")}>
              <ParallaxImg
                src={layers.sky}
                alt=""
                priority
                sizes="(max-width: 640px) 100vw, 1280px"
              />
            </LayerFrame>
            <LayerFrame className={styles.mid} style={driftStyle("mid")}>
              <ParallaxImg src={layers.mid} alt="" sizes="(max-width: 640px) 100vw, 1280px" />
            </LayerFrame>
            <LayerFrame className={styles.fg} style={driftStyle("fg")}>
              <ParallaxImg src={layers.fg} alt="" sizes="(max-width: 640px) 100vw, 1280px" />
            </LayerFrame>
          </>
        ) : (
          <LayerFrame className={styles.plate}>
            <ParallaxImg
              src={fallbackPlate}
              alt=""
              priority
              sizes="(max-width: 640px) 100vw, 1280px"
            />
          </LayerFrame>
        )}
        <div className={styles.scrim} />
      </div>
      {showArrival && arrivalCaption ? (
        <p className={styles.arrival} role="status">
          {arrivalCaption}
        </p>
      ) : null}
    </div>
  )
}

function LayerFrame({
  className,
  style,
  children,
}: {
  className?: string
  style?: CSSProperties
  children: ReactNode
}) {
  return (
    <div className={cn(styles.layerFrame, className)} style={style}>
      {children}
    </div>
  )
}

function ParallaxImg({
  src,
  alt,
  priority,
  sizes,
}: {
  src: string
  alt: string
  priority?: boolean
  sizes: string
}) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      priority={priority}
      className={styles.layerImg}
      sizes={sizes}
      placeholder="blur"
      blurDataURL="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='5'%3E%3Crect fill='%230E1420' width='8' height='5'/%3E%3C/svg%3E"
    />
  )
}
