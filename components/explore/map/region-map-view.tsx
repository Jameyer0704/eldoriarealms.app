"use client"

import * as React from "react"
import type { LocationId } from "@/lib/game/locations"
import { sameLocationId } from "@/lib/game/location-id"
import { hasQuestFlag } from "@/lib/game/location-presence"
import type { ExploreTravelWorldState, RegionMapModel } from "@/lib/game/explore/travel-types"
import {
  buildRegionMapModel,
  destinationCardCopy,
  neighbors,
  travelCostLabel,
} from "@/lib/game/explore/travel-index"
import { regionIdForGameLocation } from "@/lib/world/regions/location-bridge"
import { MapLegend } from "@/components/explore/map/map-legend"
import { MapNodeMarker } from "@/components/explore/map/map-node-marker"
import { MapLegend } from "@/components/explore/map/map-legend"
import styles from "@/components/explore/map/region-map.module.css"
import { cn } from "@/lib/utils"

export type RegionMapNodeDecor = {
  tracked?: boolean
  romancePresent?: boolean
}

export type RegionMapViewProps = {
  state: ExploreTravelWorldState
  memory?: Record<string, unknown> | null
  selectedId?: LocationId | null
  onSelectNode?: (id: LocationId) => void
  onTravelHere?: (to: LocationId) => void
  onFastTravel?: (to: LocationId) => void
  onEnter?: (locationId: LocationId) => void
  travelBlocked?: boolean
  layout?: "sheet" | "embedded"
  nodeDecor?: Partial<Record<string, RegionMapNodeDecor>>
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
  layout = "embedded",
  nodeDecor = {},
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

  const nodeFor = (id: string | null | undefined) => {
    if (!id) return null
    return (
      nodesById.get(id) ??
      model.nodes.find((node) => sameLocationId(String(node.id), id)) ??
      null
    )
  }

  const selection =
    nodeFor(selectedId) ??
    nodeFor(state.currentLocationId) ??
    null
  const selectionIsCurrent = Boolean(
    selection && sameLocationId(String(selection.id), state.currentLocationId),
  )
  const [enterNotice, setEnterNotice] = React.useState<string | null>(null)

  const width = 360
  const height = 240

  const edgeLines = model.edges.map((edge) => {
    const a = nodesById.get(edge.from)
    const b = nodesById.get(edge.to)
    if (!a || !b) return null
    if (a.state === "undiscovered" || b.state === "undiscovered") return null
    const active =
      (edge.from === state.currentLocationId && edge.to === selection?.id) ||
      (edge.to === state.currentLocationId && edge.from === selection?.id)
    const className = edge.locked
      ? `${styles.edge} ${styles.edgeLocked}`
      : active
        ? `${styles.edge} ${styles.edgeActive}`
        : styles.edge
    return (
      <path
        key={`${edge.from}-${edge.to}`}
        d={edgePath(a.x, a.y, b.x, b.y, width, height)}
        className={className}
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
    !selectionIsCurrent &&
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
    !selectionIsCurrent &&
    selection!.kind === "location" &&
    visits >= 1 &&
    state.discoveredLocationIds.has(selection!.id as LocationId) &&
    !travelBlocked

  const hint =
    selection && selection.state === "locked"
      ? "Not yet. Something still bars the way."
      : selection
        ? destinationCardCopy(selection.state, selection.lockedReason)
        : null

  return (
    <section
      className={cn(styles.shell, layout === "sheet" && styles.sheet)}
      aria-label="Map"
      data-testid="region-map-view"
    >
      <header className={styles.toolbar}>
        <p className={styles.mapTitle}>Map</p>
        <h2 className={styles.regionTitle}>{model.title}</h2>
      </header>
      <MapLegend />
      <div className={styles.chart} role="group" aria-label="Region map">
        <div className={styles.atlas} aria-hidden />
        <div className={styles.vignette} aria-hidden />
        <svg className={styles.svgLayer} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden>
          {edgeLines}
        </svg>
        {visibleNodes.map((node) => {
          const decor = nodeDecor[String(node.id)]
          return (
            <MapNodeMarker
              key={String(node.id)}
              id={String(node.id)}
              label={node.label}
              name={node.name}
              kind={node.kind}
              state={node.state}
              selected={Boolean(selection && sameLocationId(String(selection.id), String(node.id)))}
              tracked={decor?.tracked}
              romancePresent={decor?.romancePresent}
              x={node.x}
              y={node.y}
              style={{
                left: `clamp(22px, ${node.x * 100}%, 100% - 22px)`,
                top: `${node.y * 100}%`,
              }}
              onClick={() => onSelectNode?.(node.id as LocationId)}
            />
          )
        })}
      </div>
      <MapLegend />
      {selection ? (
        <div className={styles.card} aria-label={`Destination: ${selection.name}`}>
          <p className={styles.cardHint} aria-live="polite">
            <strong>{selection.name}</strong>{hint && ` · ${hint}`}
            {enterNotice ? ` · ${enterNotice}` : ""}
          </p>
          <div className={styles.actions}>
            {selectionIsCurrent || canWalk ? (
              <button
                type="button"
                className={`${styles.actionButton} ${styles.actionPrimary}`}
                disabled={!selectionIsCurrent && travelBlocked}
                onClick={() => {
                  setEnterNotice(`Entering ${selection.name}.`)
                  onEnter?.(selection.id as LocationId)
                }}
              >
                Enter {selection.name}
              </button>
            ) : null}
            <button
              type="button"
              className={`${styles.actionButton} ${canWalk ? styles.actionPrimary : ""}`}
              disabled={!canWalk}
              onClick={() => onTravelHere?.(selection.id as LocationId)}
            >
              {canWalk && walkEdge
                ? `Travel · ${travelCostLabel(walkEdge.travelTurns)}`
                : "Travel"}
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
