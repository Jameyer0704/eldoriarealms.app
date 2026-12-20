"use client"

import * as React from "react"
import type { LocationId } from "@/lib/game/locations"
import { hasQuestFlag } from "@/lib/game/location-presence"
import type { ExploreTravelWorldState, RegionMapModel } from "@/lib/game/explore/travel-types"
import {
  buildRegionMapModel,
  destinationCardCopy,
  neighbors,
  travelCostLabel,
} from "@/lib/game/explore/travel-index"
import { regionIdForGameLocation } from "@/lib/world/regions/location-bridge"
import styles from "@/components/explore/map/region-map.module.css"

export type RegionMapViewProps = {
  state: ExploreTravelWorldState
  memory?: Record<string, unknown> | null
  selectedId?: LocationId | null
  onSelectNode?: (id: LocationId) => void
  onTravelHere?: (to: LocationId) => void
  onFastTravel?: (to: LocationId) => void
  onEnter?: (locationId: LocationId) => void
  travelBlocked?: boolean
}

function stateClass(state: string): string {
  switch (state) {
    case "current":
      return styles.current
    case "discovered":
      return styles.discovered
    case "rumored":
      return styles.rumored
    case "locked":
      return styles.locked
    default:
      return styles.undiscovered
  }
}

function edgePath(x1: number, y1: number, x2: number, y2: number, width: number, height: number): string {
  return `M ${x1 * width} ${y1 * height} L ${x2 * width} ${y2 * height}`
}

export function RegionMapView({
  state,
  memory = null,
  selectedId,
  onSelectNode,
  onTravelHere,
  onFastTravel,
  onEnter,
  travelBlocked = false,
}: RegionMapViewProps) {
  const regionId = regionIdForGameLocation(state.currentLocationId)
  const model: RegionMapModel = React.useMemo(
    () => buildRegionMapModel(regionId, state, memory),
    [regionId, state, memory],
  )

  const nodesById = React.useMemo(
    () => new Map(model.nodes.map((n) => [String(n.id), n])),
    [model.nodes],
  )

  const selection =
    (selectedId && nodesById.get(selectedId)) ??
    nodesById.get(state.currentLocationId) ??
    null

  const width = 360
  const height = 240

  const edgeLines = model.edges.map((edge) => {
    const a = nodesById.get(edge.from)
    const b = nodesById.get(edge.to)
    if (!a || !b) return null
    if (a.state === "undiscovered" && b.state === "undiscovered") return null
    return (
      <path
        key={`${edge.from}-${edge.to}`}
        d={edgePath(a.x, a.y, b.x, b.y, width, height)}
        className={edge.locked ? `${styles.edge} ${styles.edgeLocked}` : styles.edge}
      />
    )
  })

  const visibleNodes = model.nodes.filter((n) => n.state !== "undiscovered")

  const walkEdge =
    selection && selection.kind === "location"
      ? neighbors(state.currentLocationId, memory).find((n) => n.to === selection.id)
      : undefined

  const walkLocked =
    walkEdge?.exit.lockedUntil && !hasQuestFlag(memory, walkEdge.exit.lockedUntil)

  const canWalk =
    Boolean(selection) &&
    selection!.id !== state.currentLocationId &&
    selection!.kind === "location" &&
    Boolean(walkEdge) &&
    !walkLocked &&
    !travelBlocked

  const visits =
    selection && selection.kind === "location"
      ? state.placeVisits.get(selection.id as LocationId)?.visits ?? 0
      : 0

  const canFast =
    Boolean(selection) &&
    selection!.id !== state.currentLocationId &&
    selection!.kind === "location" &&
    visits >= 1 &&
    state.discoveredLocationIds.has(selection!.id as LocationId) &&
    !travelBlocked

  const hint = selection ? destinationCardCopy(selection.state, selection.lockedReason) : null

  return (
    <section className={styles.shell} aria-label={model.title}>
      <h2 className={styles.title}>{model.title}</h2>
      <div className={styles.chart} role="group" aria-label="Region map">
        <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet">
          {edgeLines}
        </svg>
        {visibleNodes.map((node) => (
          <button
            key={String(node.id)}
            type="button"
            className={`${styles.nodeButton} ${stateClass(node.state)}`}
            style={{ left: `${node.x * 100}%`, top: `${node.y * 100}%` }}
            aria-label={`${node.label}${node.state === "current" ? ", you are here" : ""}`}
            aria-pressed={selection?.id === node.id}
            onClick={() => onSelectNode?.(node.id as LocationId)}
          >
            {node.state === "rumored" ? "?" : node.label}
          </button>
        ))}
      </div>
      {selection ? (
        <div className={styles.card} aria-label={`Destination: ${selection.name}`}>
          {hint ? <p className={styles.cardHint}>{hint}</p> : null}
          <div className={styles.actions}>
            {selection.id === state.currentLocationId ? (
              <button
                type="button"
                className={`${styles.actionButton} ${styles.actionPrimary}`}
                onClick={() => onEnter?.(selection.id as LocationId)}
              >
                Enter
              </button>
            ) : null}
            <button type="button" className={styles.actionButton} disabled={!canWalk} onClick={() => onTravelHere?.(selection.id as LocationId)}>
              {canWalk && walkEdge
                ? `Travel here · ${travelCostLabel(walkEdge.travelTurns)}`
                : "Travel here"}
            </button>
            <button
              type="button"
              className={styles.actionButton}
              disabled={!canFast}
              onClick={() => onFastTravel?.(selection.id as LocationId)}
            >
              Go straight there
            </button>
          </div>
        </div>
      ) : (
        <p className={`${styles.cardHint} ${styles.card}`}>Tap a place to see the way.</p>
      )}
    </section>
  )
}