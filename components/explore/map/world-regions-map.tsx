"use client"

import * as React from "react"
import { CommandForm, navigateButtons } from "@/components/game/command-form"
import { mapName } from "@/lib/game/explore/map-commands"
import type { ExploreTravelWorldState, WorldRegionMapNode } from "@/lib/game/explore/travel-types"
import { buildWorldRegionMap } from "@/lib/game/explore/travel-graph"
import type { RegionGateContext, RegionId } from "@/lib/world/regions/types"
import { regionIdForGameLocation } from "@/lib/world/regions/location-bridge"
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
  const [localId, setLocalId] = React.useState<RegionId>()
  const selection = selectedId ?? localId ?? current
  const visible = nodes.filter(node => node.state !== "undiscovered")
  function select(id: RegionId) {
    setLocalId(id)
    onSelectRegion?.(id)
  }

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
      <div className={styles.chart} role="group" aria-label="World map" onKeyDown={event => navigateButtons(event)}>
        <div className={styles.atlas} aria-hidden />
        <div className={styles.vignette} aria-hidden />
        {visible
          .map((node) => (
            <MapNodeMarker
              key={node.id}
              id={node.id}
              label={node.name.replace(/^The\s+/, "")}
              name={node.name}
              kind="region_hub"
              state={node.state}
              selected={selection === node.id}
              style={{ left: `clamp(3rem, ${node.x * 100}%, 100% - 3rem)`, top: `clamp(2.75rem, ${node.y * 100}%, 100% - 2.75rem)` }}
              onClick={() => select(node.id)}
            />
          ))}
      </div>
      <p role="status" className={`${styles.cardHint} ${styles.card}`}>
        {visible.find(n => n.id === selection)?.name} · {visible.find(n => n.id === selection)?.lockedReason ??
          "Choose a region to see its local map."}
      </p>
      <CommandForm label="Region command" hint="Type a region name." run={text => {
        const node = visible.find(n => mapName(n.name) === mapName(text) || mapName(n.id) === mapName(text))
        if (!node) return false
        select(node.id)
        return true
      }} />
    </section>
  )
}