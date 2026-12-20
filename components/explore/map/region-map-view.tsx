"use client"

import * as React from "react"
import type { LocationId } from "@/lib/game/locations"
import { CommandForm, navigateButtons } from "@/components/game/command-form"
import { matchMapCommand, runMapNavigation } from "@/lib/game/explore/map-commands"
import type { CommandResult } from "@/lib/game/action-commands"
import type { ExploreTravelWorldState, RegionMapModel } from "@/lib/game/explore/travel-types"
import {
  buildRegionMapModel,
  destinationCardCopy,
  resolveTravel,
  travelCostLabel,
} from "@/lib/game/explore/travel-index"
import { regionIdForGameLocation } from "@/lib/world/regions/location-bridge"
import { MapNodeMarker } from "@/components/explore/map/map-node-marker"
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
  onTravelHere?: (to: LocationId, source: "map" | "typed") => void
  onFastTravel?: (to: LocationId, source: "map" | "typed") => void
  onEnter?: (locationId: LocationId) => void
  onClose?: () => void
  onLandmarks?: () => void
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
  onClose,
  onLandmarks,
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

  const [localId, setLocalId] = React.useState<LocationId>()
  const visibleNodes = model.nodes.filter(n => n.state !== "undiscovered")
  const selection = visibleNodes.find(node => node.id === (selectedId ?? localId))
    ?? nodesById.get(state.currentLocationId)
  const selected = selection?.id as LocationId | undefined

  function select(id: LocationId) {
    setLocalId(id)
    onSelectNode?.(id)
  }

  function route(id: LocationId, mode: "walk" | "fast") {
    return resolveTravel({ from: state.currentLocationId, to: id, mode }, state, memory)
  }

  function choose(id: LocationId, action: "select" | "enter" | "walk" | "fast", source: "map" | "typed"): CommandResult {
    if (action === "select") { select(id); return true }
    if (action === "enter") {
      if (!onEnter || id !== state.currentLocationId) return "You can only enter your current location."
      onEnter(id)
      return true
    }
    const travel = action === "fast" ? onFastTravel : onTravelHere
    if (!travel || travelBlocked || id === state.currentLocationId) return "Travel is unavailable right now."
    const result = route(id, action)
    if (!result.ok) return result.refused
    travel(id, source)
    return true
  }

  const width = 360
  const height = 240

  const edgeLines = model.edges.map((edge) => {
    const a = nodesById.get(edge.from)
    const b = nodesById.get(edge.to)
    if (!a || !b) return null
    if (a.state === "undiscovered" && b.state === "undiscovered") return null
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

  const destination = selected && selected !== state.currentLocationId && selection?.kind === "location"
  const walk = destination && route(selected, "walk")
  const canWalk = !!(walk && walk.ok && !travelBlocked && onTravelHere)
  const canFast = !!(destination && !travelBlocked && onFastTravel && route(selected, "fast").ok)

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
      <div className={styles.chart} role="group" aria-label="Region map" onKeyDown={event => navigateButtons(event)}>
        <div className={styles.atlas} aria-hidden />
        <div className={styles.vignette} aria-hidden />
        <svg aria-hidden className={styles.svgLayer} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet">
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
              selected={selection?.id === node.id}
              tracked={decor?.tracked}
              romancePresent={decor?.romancePresent}
              style={{ left: `clamp(3rem, ${node.x * 100}%, 100% - 3rem)`, top: `clamp(2.75rem, ${node.y * 100}%, 100% - 2.75rem)` }}
              onClick={() => select(node.id as LocationId)}
            />
          )
        })}
      </div>
      {selection ? (
        <div className={styles.card}>
          <p role="status" aria-atomic="true" className={styles.cardHint}>
            <strong>{selection.name}</strong>{hint && " · " + hint}
            {walk && !walk.ok && !canFast && " · " + walk.refused}
          </p>
          <div className={styles.actions}>
            {onEnter && selection.id === state.currentLocationId ? (
              <button
                type="button"
                className={`${styles.actionButton} ${styles.actionPrimary}`}
                onClick={() => choose(state.currentLocationId, "enter", "map")}
              >
                Enter
              </button>
            ) : null}
            <button
              type="button"
              className={`${styles.actionButton} ${canWalk ? styles.actionPrimary : ""}`}
              disabled={!canWalk}
              onClick={() => selected && choose(selected, "walk", "map")}
            >
              {canWalk && walk && walk.ok
                ? `Travel · ${travelCostLabel(walk.travelClockTurns)}`
                : "Travel"}
            </button>
            <button
              type="button"
              className={styles.actionButton}
              disabled={!canFast}
              onClick={() => selected && choose(selected, "fast", "map")}
            >
              Go straight there
            </button>
          </div>
        </div>
      ) : (
        <p className={`${styles.cardHint} ${styles.card}`}>Tap a place to see the way.</p>
      )}
      <CommandForm
        label="Map command"
        hint="Type a place to select it. Use Travel, Go straight there, or Enter at your current location."
        run={text => {
          if (runMapNavigation(text, onClose, onLandmarks)) return true
          const match = matchMapCommand(text, model, selected)
          return match ? choose(match.id, match.action, "typed") : "Choose a place shown on this map."
        }}
      />
    </section>
  )
}
