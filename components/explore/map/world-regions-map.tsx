"use client"

import * as React from "react"
import type { ExploreTravelWorldState, WorldRegionMapNode } from "@/lib/game/explore/travel-types"
import { buildWorldRegionMap } from "@/lib/game/explore/travel-graph"
import type { RegionGateContext, RegionId } from "@/lib/world/regions/types"
import { regionIdForGameLocation } from "@/lib/world/regions/location-bridge"
import { MapLegend } from "@/components/explore/map/map-legend"
import { MapNodeMarker } from "@/components/explore/map/map-node-marker"
import styles from "@/components/explore/map/region-map.module.css"
import { cn } from "@/lib/utils"

export type WorldRegionsMapProps = {
  state: ExploreTravelWorldState
  gate: RegionGateContext
  onSelectRegion?: (id: RegionId) => void
  selectedId?: RegionId | null
  layout?: "sheet" | "embedded"
}

export function WorldRegionsMap({
  state,
  gate,
  onSelectRegion,
  selectedId,
  layout = "embedded",
}: WorldRegionsMapProps) {
  const nodes: WorldRegionMapNode[] = React.useMemo(
    () => buildWorldRegionMap(state, gate),
    [state, gate],
  )
  const current = regionIdForGameLocation(state.currentLocationId)
  const selection = selectedId ?? null

  return (
    <section
      className={cn(styles.shell, layout === "sheet" && styles.sheet)}
      aria-label="Map"
      data-testid="world-regions-map"
    >
      <header className={styles.toolbar}>
        <p className={styles.mapTitle}>Map</p>
        <h2 className={styles.regionTitle}>The Realms of Eldoria</h2>
      </header>
      <MapLegend />
      <div className={styles.chart} role="group" aria-label="World map">
        <div className={styles.atlas} aria-hidden />
        <div className={styles.vignette} aria-hidden />
        {nodes
          .filter((node) => node.state !== "undiscovered")
          .map((node) => (
            <MapNodeMarker
              key={node.id}
              id={node.id}
              label={node.name.replace(/^The\s+/, "")}
              name={node.name}
              kind="region_hub"
              state={node.state}
              selected={selection === node.id || node.id === current}
              x={node.x}
              y={node.y}
              style={{ left: `${node.x * 100}%`, top: `${node.y * 100}%` }}
              onClick={() => onSelectRegion?.(node.id)}
            />
          ))}
      </div>
      {selection ? (
        <p className={`${styles.cardHint} ${styles.card}`}>
          {nodes.find((n) => n.id === selection)?.lockedReason ??
            "Tap a region to open its local map."}
        </p>
      ) : (
        <p className={`${styles.cardHint} ${styles.card}`}>Tap a region to open its local map.</p>
      )}
    </section>
  )
}