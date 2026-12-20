"use client"

import * as React from "react"
import type { ExploreTravelWorldState, WorldRegionMapNode } from "@/lib/game/explore/travel-types"
import { buildWorldRegionMap } from "@/lib/game/explore/travel-graph"
import type { RegionGateContext, RegionId } from "@/lib/world/regions/types"
import { regionIdForGameLocation } from "@/lib/world/regions/location-bridge"
import styles from "@/components/explore/map/region-map.module.css"

export type WorldRegionsMapProps = {
  state: ExploreTravelWorldState
  gate: RegionGateContext
  onSelectRegion?: (id: RegionId) => void
  selectedId?: RegionId | null
}

export function WorldRegionsMap({ state, gate, onSelectRegion, selectedId }: WorldRegionsMapProps) {
  const nodes: WorldRegionMapNode[] = React.useMemo(
    () => buildWorldRegionMap(state, gate),
    [state, gate],
  )
  const current = regionIdForGameLocation(state.currentLocationId)

  return (
    <section className={styles.shell} aria-label="The Realms of Eldoria">
      <h2 className={styles.title}>The Realms of Eldoria</h2>
      <div className={styles.chart} role="group" aria-label="World map">
        {nodes.map((node) => (
          <button
            key={node.id}
            type="button"
            className={`${styles.nodeButton} ${
              node.state === "current"
                ? styles.current
                : node.state === "discovered"
                  ? styles.discovered
                  : node.state === "rumored"
                    ? styles.rumored
                    : node.state === "locked"
                      ? styles.locked
                      : styles.undiscovered
            }`}
            style={{ left: `${node.x * 100}%`, top: `${node.y * 100}%` }}
            disabled={node.state === "undiscovered"}
            aria-pressed={selectedId === node.id || node.id === current}
            aria-label={node.name}
            onClick={() => onSelectRegion?.(node.id)}
          >
            {node.state === "rumored" ? "?" : node.name.replace("The ", "")}
          </button>
        ))}
      </div>
      {selectedId ? (
        <p className={`${styles.cardHint} ${styles.card}`}>
          {nodes.find((n) => n.id === selectedId)?.lockedReason ?? "Tap Regions to travel between realms."}
        </p>
      ) : (
        <p className={`${styles.cardHint} ${styles.card}`}>Tap a region to open its local map.</p>
      )}
    </section>
  )
}