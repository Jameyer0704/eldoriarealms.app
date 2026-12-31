"use client"

import * as React from "react"
import { MapLockIcon } from "@/components/explore/map/map-lock-icon"
import styles from "@/components/explore/map/map-drawer.module.css"
import {
  mapDrawerPlateSrc,
  mapRoadsForLocations,
  sameMapLocation,
} from "@/lib/game/explore/map-drawer-model"
import { layoutMapChart } from "@/lib/game/explore/map-drawer-layout"
import {
  mapLockReason,
  runMapTravel,
} from "@/lib/game/explore/map-drawer-travel"
import type { MapDrawerProps } from "@/lib/game/explore/map-drawer-types"
import { cn } from "@/lib/utils"

type TravelPhase = "idle" | "optimistic" | "confirmed" | "failed"

const LEGEND = [
  { key: "current", label: "You are here" },
  { key: "open", label: "Open road" },
  { key: "locked", label: "Locked" },
  { key: "quest", label: "Quest" },
] as const

function placeName(
  locations: MapDrawerProps["locations"],
  locationId: string,
): string {
  return (
    locations.find((place) => sameMapLocation(place.id, locationId))?.name ?? locationId
  )
}

function unionBox(
  pin: { x: number; y: number; width: number; height: number },
  label: { x: number; y: number; width: number; height: number },
) {
  const x = Math.min(pin.x, label.x)
  const y = Math.min(pin.y, label.y)
  return {
    x,
    y,
    width: Math.max(pin.x + pin.width, label.x + label.width) - x,
    height: Math.max(pin.y + pin.height, label.y + label.height) - y,
  }
}

export function MapDrawer({
  locations,
  currentLocationId,
  locks = [],
  questMarkers = [],
  onTravel,
  narration,
  travelBlockedReason = null,
  className,
}: MapDrawerProps) {
  const chartRef = React.useRef<HTMLDivElement>(null)
  const [chartSize, setChartSize] = React.useState({ width: 366, height: 520 })
  const [phase, setPhase] = React.useState<TravelPhase>("idle")
  const [pendingId, setPendingId] = React.useState<string | null>(null)
  const [arrivedByTravel, setArrivedByTravel] = React.useState(false)
  const [lockNotice, setLockNotice] = React.useState<string | null>(null)
  const [failure, setFailure] = React.useState<string | null>(null)
  const [keptNarration, setKeptNarration] = React.useState(narration ?? "")
  const travelGen = React.useRef(0)

  React.useEffect(() => {
    if (narration) setKeptNarration(narration)
  }, [narration])

  React.useEffect(() => {
    const node = chartRef.current
    if (!node || typeof ResizeObserver === "undefined") return
    const update = () => {
      const rect = node.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        setChartSize({ width: Math.round(rect.width), height: Math.round(rect.height) })
      }
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const layout = React.useMemo(
    () =>
      layoutMapChart(
        locations.map((place) => ({ id: place.id, label: place.name })),
        chartSize,
      ),
    [locations, chartSize],
  )

  const roads = React.useMemo(
    () => mapRoadsForLocations(locations.map((place) => place.id)),
    [locations],
  )

  const nodeById = React.useMemo(() => {
    const map = new Map(layout.nodes.map((node) => [node.id, node]))
    return map
  }, [layout.nodes])

  const questByPlace = React.useMemo(() => {
    const map = new Map<string, (typeof questMarkers)[number]>()
    for (const marker of questMarkers) {
      const place = locations.find((row) => sameMapLocation(row.id, marker.locationId))
      if (place) map.set(place.id, marker)
    }
    return map
  }, [locations, questMarkers])

  const beginTravel = React.useCallback(
    async (locationId: string) => {
      const locked = mapLockReason(locationId, locks)
      if (locked) {
        setLockNotice(locked)
        setFailure(null)
        setPhase("idle")
        setPendingId(null)
        setArrivedByTravel(false)
        return
      }
      if (travelBlockedReason) {
        setLockNotice(travelBlockedReason)
        return
      }
      if (sameMapLocation(locationId, currentLocationId)) {
        setLockNotice(null)
        setFailure(null)
        setPhase("confirmed")
        setPendingId(locationId)
        setArrivedByTravel(false)
        return
      }

      const gen = ++travelGen.current
      setLockNotice(null)
      setFailure(null)
      setPendingId(locationId)
      setArrivedByTravel(true)
      setPhase("optimistic")

      const result = await runMapTravel({
        locationId,
        currentLocationId,
        locks,
        narration: keptNarration || narration,
        send: onTravel,
      })
      if (gen !== travelGen.current) return

      if ("blocked" in result && result.blocked) {
        setPhase("idle")
        setLockNotice(result.message)
        setPendingId(null)
        setArrivedByTravel(false)
        return
      }
      if (result.ok) {
        if (result.narration) setKeptNarration(result.narration)
        setPhase("confirmed")
        return
      }
      if (result.narration) setKeptNarration(result.narration)
      setFailure(result.message)
      setPhase("failed")
    },
    [currentLocationId, keptNarration, locks, narration, onTravel, travelBlockedReason],
  )

  const statusText = (() => {
    if (lockNotice) return lockNotice
    if (phase === "optimistic" && pendingId) {
      return `Setting out for ${placeName(locations, pendingId)}…`
    }
    if (phase === "confirmed" && pendingId) {
      if (!arrivedByTravel) return "You are already here."
      return `Arrived at ${placeName(locations, pendingId)}.`
    }
    if (phase === "failed" && failure) return failure
    const here = placeName(locations, currentLocationId)
    return `You are at ${here}. Tap a place to travel.`
  })()

  return (
    <section
      className={cn(styles.drawer, className)}
      aria-label="Map"
      data-testid="map-drawer"
      data-travel-phase={phase}
    >
      <header className={styles.header}>
        <p className={styles.kicker}>Map</p>
        <h2 className={styles.title}>The Harbor Roads</h2>
      </header>

      <aside className={styles.legend} aria-label="Map legend" data-legend-count="1">
        <ul className={styles.legendList}>
          {LEGEND.map((item) => (
            <li key={item.key}>
              <span className={styles.swatch} data-legend-swatch={item.key} aria-hidden />
              {item.label}
            </li>
          ))}
        </ul>
      </aside>

      <div ref={chartRef} className={styles.chart} role="group" aria-label="Illustrated harbor map">
        <svg className={styles.roads} aria-hidden>
          {roads.map(([fromId, toId]) => {
            const from = nodeById.get(fromId)
            const to = nodeById.get(toId)
            if (!from || !to) return null
            const x1 = from.pin.x + from.pin.width / 2
            const y1 = from.pin.y + from.pin.height / 2
            const x2 = to.pin.x + to.pin.width / 2
            const y2 = to.pin.y + to.pin.height / 2
            return (
              <path
                key={`${fromId}-${toId}`}
                data-map-road={`${fromId}|${toId}`}
                d={`M ${x1} ${y1} C ${(x1 + x2) / 2} ${y1}, ${(x1 + x2) / 2} ${y2}, ${x2} ${y2}`}
              />
            )
          })}
        </svg>

        {layout.nodes.map((node) => {
          const place = locations.find((row) => row.id === node.id)
          if (!place) return null
          const locked = Boolean(mapLockReason(place.id, locks))
          const current = sameMapLocation(place.id, currentLocationId)
          const quest = questByPlace.get(place.id)
          const traveling = phase === "optimistic" && pendingId === place.id
          const plate = mapDrawerPlateSrc(place.id)
          const hit = unionBox(node.pin, node.labelBox)
          return (
            <button
              key={place.id}
              type="button"
              className={cn(
                styles.place,
                current && styles.placeCurrent,
                locked && styles.placeLocked,
                traveling && styles.placeTraveling,
              )}
              style={{
                left: hit.x,
                top: hit.y,
                width: hit.width,
                height: hit.height,
              }}
              data-map-place={place.id}
              data-testid={`travel-${place.id}`}
              data-map-locked={locked ? "true" : "false"}
              data-quest-step={quest?.stepId}
              aria-label={
                locked
                  ? `${place.name}, locked. ${mapLockReason(place.id, locks)}`
                  : current
                    ? `${place.name}, you are here`
                    : `Travel to ${place.name}`
              }
              aria-current={current ? "true" : undefined}
              onClick={() => {
                void beginTravel(place.id)
              }}
            >
              <span
                className={styles.pin}
                data-map-pin={place.id}
                style={{
                  left: node.pin.x - hit.x,
                  top: node.pin.y - hit.y,
                  width: node.pin.width,
                  height: node.pin.height,
                }}
                aria-hidden
              >
                {plate ? (
                  <img src={plate} alt="" className={styles.plate} />
                ) : (
                  <span className={styles.rivervaleMark}>
                    {locked && place.id.includes("lantern_bridge")
                      ? "R"
                      : place.name.trim().charAt(0).toUpperCase()}
                  </span>
                )}
                {locked ? (
                  <span className={styles.lockBadge} data-testid="map-lock-badge">
                    <MapLockIcon />
                  </span>
                ) : null}
                {quest ? <span className={styles.questPin} data-testid="map-quest-marker" /> : null}
              </span>
              <span
                className={styles.label}
                data-map-label={place.id}
                style={{
                  left: node.labelBox.x - hit.x,
                  top: node.labelBox.y - hit.y,
                  width: node.labelBox.width,
                  height: node.labelBox.height,
                }}
              >
                {place.name}
              </span>
            </button>
          )
        })}
      </div>

      <footer className={styles.footer}>
        <p className={styles.status} role="status" aria-live="polite" data-testid="map-travel-status">
          {statusText}
        </p>
        {keptNarration ? (
          <p className={styles.narration} data-testid="map-kept-narration">
            {keptNarration}
          </p>
        ) : null}
        {phase === "failed" && pendingId ? (
          <button
            type="button"
            className={styles.retry}
            data-testid="map-travel-retry"
            onClick={() => {
              void beginTravel(pendingId)
            }}
          >
            Retry travel
          </button>
        ) : null}
      </footer>
    </section>
  )
}
