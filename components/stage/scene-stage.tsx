"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Atmosphere } from "@/components/stage/atmosphere"
import { CombatSlot } from "@/components/stage/combat-slot"
import { HotspotLayer } from "@/components/stage/hotspot-layer"
import { PlateStack } from "@/components/stage/plate-stack"
import { PortraitStage } from "@/components/stage/portrait-stage"
import type { SceneStageProps } from "@/components/stage/types"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { clampStageHotspots } from "@/lib/art/stage-hotspots"
import { resolveStagePlate } from "@/lib/art/stage-plates"
import { cn } from "@/lib/utils"
import styles from "./scene-stage.module.css"

export function SceneStage({
  locationId,
  locationLabel,
  timeOfDay = "afternoon",
  weather = "clear",
  speaker = null,
  hotspots,
  combat = null,
  layout = "stage",
  collapsed = false,
  reducedMotion: reducedMotionProp,
  motion = "full",
  className,
  onHotspot,
  onToggleCollapsed,
}: SceneStageProps) {
  const systemReduced = useReducedMotion()
  const reducedMotion = reducedMotionProp ?? systemReduced
  const plate = useMemo(
    () => resolveStagePlate(locationId, timeOfDay, weather),
    [locationId, timeOfDay, weather],
  )
  const points = useMemo(() => clampStageHotspots(hotspots), [hotspots])
  const rootRef = useRef<HTMLElement | null>(null)
  const [previousSrc, setPreviousSrc] = useState<string | null>(null)
  const [paused, setPaused] = useState(false)
  const currentSrc = useRef(plate.src)

  useEffect(() => {
    if (plate.src === currentSrc.current) return
    if (!reducedMotion && motion === "full") setPreviousSrc(currentSrc.current)
    currentSrc.current = plate.src
  }, [plate.src, reducedMotion, motion])

  useEffect(() => {
    if (!previousSrc) return
    const timer = window.setTimeout(() => setPreviousSrc(null), reducedMotion ? 0 : 540)
    return () => window.clearTimeout(timer)
  }, [previousSrc, reducedMotion])

  useEffect(() => {
    const node = rootRef.current
    if (!node) return
    const onVis = () => setPaused(document.hidden)
    document.addEventListener("visibilitychange", onVis)
    const observer = new IntersectionObserver(
      ([entry]) => setPaused(!entry?.isIntersecting || document.hidden),
      { threshold: 0.15 },
    )
    observer.observe(node)
    return () => {
      document.removeEventListener("visibilitychange", onVis)
      observer.disconnect()
    }
  }, [])

  const liveMotion = motion === "full" && !reducedMotion && !paused && !collapsed
  const compactHotspots = layout === "banner"
  const speakerSide = speaker && !combat ? (speaker.side ?? "left") : null
  const title = locationLabel ?? plate.label
  const climateLabel = plate.rain ? "rain" : plate.timeOfDay

  return (
    <section
      ref={rootRef}
      className={cn(
        styles.stage,
        layout === "banner" && styles.banner,
        collapsed && styles.collapsed,
        className,
      )}
      data-testid="scene-stage"
      data-location={plate.slug}
      data-variant={plate.variant}
      data-weather={plate.weather}
      data-layout={layout}
      data-collapsed={collapsed ? "true" : "false"}
      aria-label={`${title}, ${climateLabel}`}
    >
      <PlateStack
        src={plate.src}
        previousSrc={previousSrc}
        alt={`${title} at ${plate.timeOfDay}`}
        kenBurns={liveMotion}
        preload={motion === "full"}
      />
      <Atmosphere plate={plate} reducedMotion={!liveMotion} paused={paused || collapsed} />
      {!collapsed ? (
        <PortraitStage speaker={combat ? null : speaker} reducedMotion={reducedMotion || motion === "static"} />
      ) : null}
      <div className={styles.chrome}>
        <div className={styles.topBar}>
          <div className={styles.placeChip}>
            <span>{title}</span>
            <span className={styles.placeMeta}>
              {plate.timeOfDay}
              {plate.rain ? " · rain" : ""}
            </span>
          </div>
          {onToggleCollapsed ? (
            <button
              type="button"
              className={styles.collapseBtn}
              onClick={onToggleCollapsed}
              aria-expanded={!collapsed}
            >
              {collapsed ? "Show scene" : "Hide scene"}
            </button>
          ) : null}
        </div>
        {!collapsed && combat ? <CombatSlot combat={combat} /> : null}
      </div>
      {!collapsed ? (
        <HotspotLayer
          hotspots={points}
          compact={compactHotspots}
          speakerSide={speakerSide}
          onHotspot={onHotspot}
        />
      ) : null}
    </section>
  )
}

export type { SceneStageProps } from "@/components/stage/types"
