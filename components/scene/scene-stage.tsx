"use client"

import { SceneAmbientLayer } from "@/components/scene/scene-ambient"
import { ambientPresetsFor } from "@/components/scene/scene-ambient-presets"
import { ScenePlateStack } from "@/components/scene/scene-plate-stack"
import { cartoonLocationPlateUrl, resolveSceneLayers } from "@/components/scene/scene-plates"
import type { AmbientPresetId, SceneLayerSet, SceneStageProps } from "@/components/scene/scene-types"
import styles from "@/components/scene/scene-stage.module.css"
import { useSceneMotion } from "@/components/scene/use-scene-motion"
import { cn } from "@/lib/utils"
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react"

const TIME_CROSSFADE_MS = 700
const LOCATION_CROSSFADE_MS = 420
const REDUCED_CROSSFADE_MS = 160

type DisplayState = {
  key: string
  locationSlug: string
  layers: SceneLayerSet
}

export function SceneStage({
  locationSlug,
  plateVariant,
  layers: layersOverride,
  preferMobilePlate = true,
  ambient = "auto",
  reducedMotion: reducedMotionProp,
  pauseWhenHidden = true,
  className,
  children,
  loading = false,
  loadingLabel = "Painting the scene…",
}: SceneStageProps) {
  const { rootRef, reduced, paused } = useSceneMotion(reducedMotionProp, pauseWhenHidden)

  const activeLayers = useMemo(() => {
    const layers = resolveSceneLayers(locationSlug, plateVariant, false, layersOverride)
    if (!preferMobilePlate || layersOverride || !layers.bg) return layers
    return { ...layers, mobileBg: cartoonLocationPlateUrl(locationSlug, plateVariant, true) }
  }, [locationSlug, plateVariant, preferMobilePlate, layersOverride])

  // A viewport change should select a source, not mount a second crossfade stack.
  const stackKey = `${locationSlug}:${plateVariant}`

  const [display, setDisplay] = useState<DisplayState>(() => ({
    key: stackKey,
    locationSlug,
    layers: activeLayers,
  }))
  const [previous, setPrevious] = useState<DisplayState | null>(null)
  const [transition, setTransition] = useState<"time" | "location" | null>(null)
  const displayRef = useRef(display)

  useEffect(() => {
    displayRef.current = display
  }, [display])

  useEffect(() => {
    if (stackKey === displayRef.current.key) {
      setDisplay((prev) =>
        prev.layers === activeLayers ? prev : { ...prev, layers: activeLayers },
      )
      return
    }
    const prior = displayRef.current
    const kind: "time" | "location" =
      locationSlug !== prior.locationSlug ? "location" : "time"
    const next: DisplayState = { key: stackKey, locationSlug, layers: activeLayers }
    if (reduced) {
      setPrevious(null)
      setTransition(null)
      setDisplay(next)
      return
    }
    setPrevious(prior)
    setTransition(kind)
    setDisplay(next)
  }, [stackKey, locationSlug, activeLayers, reduced])

  useEffect(() => {
    if (!previous || !transition) return
    const ms =
      transition === "location"
        ? reduced
          ? REDUCED_CROSSFADE_MS
          : LOCATION_CROSSFADE_MS
        : reduced
          ? REDUCED_CROSSFADE_MS
          : TIME_CROSSFADE_MS
    const timer = window.setTimeout(() => {
      setPrevious(null)
      setTransition(null)
    }, ms)
    return () => window.clearTimeout(timer)
  }, [previous, transition, reduced])

  const ambientPresets: AmbientPresetId[] = useMemo(() => {
    if (ambient === "none") return []
    if (ambient !== "auto") return [ambient]
    return ambientPresetsFor(locationSlug, plateVariant)
  }, [ambient, locationSlug, plateVariant])

  const fadeMs =
    transition === "location"
      ? reduced
        ? REDUCED_CROSSFADE_MS
        : LOCATION_CROSSFADE_MS
      : reduced
        ? REDUCED_CROSSFADE_MS
        : TIME_CROSSFADE_MS

  const crossfadeStyle = { "--scene-crossfade-ms": `${fadeMs}ms` } as CSSProperties

  return (
    <div
      ref={rootRef}
      className={cn(
        styles.stage,
        reduced && styles.reduced,
        paused && styles.paused,
        className,
      )}
      data-location={locationSlug}
      data-plate-variant={plateVariant}
      data-testid="scene-stage"
    >
      <div className={styles.layerStack}>
        {previous ? (
          <ScenePlateStack
            key={previous.key}
            layers={previous.layers}
            parallax={!reduced && !paused}
            className={cn(styles.crossfadeLayer, styles.crossfadeOut, reduced && styles.crossfadeFast)}
            style={crossfadeStyle}
          />
        ) : null}
        <ScenePlateStack
          key={display.key}
          layers={display.layers}
          parallax={!reduced && !paused}
          slideIn={transition === "location" && !reduced}
          className={cn(
            styles.crossfadeLayer,
            previous ? styles.crossfadeIn : styles.crossfadeActive,
            reduced && styles.crossfadeFast,
          )}
          style={previous ? crossfadeStyle : undefined}
        />
      </div>

      {!reduced && !paused
        ? ambientPresets.map((preset) => (
            <SceneAmbientLayer key={preset} preset={preset} />
          ))
        : null}

      {loading && !reduced ? (
        <>
          <div className={styles.shimmer} aria-hidden />
          <div className={styles.loadingPill} role="status">
            {loadingLabel}
          </div>
        </>
      ) : null}

      {children ? <div className={styles.portraitDock}>{children}</div> : null}
    </div>
  )
}