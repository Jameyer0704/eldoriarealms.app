"use client"

import { MapMarkerIcon } from "@/components/explore/map/map-marker-icon"
import { markerKindForLocation } from "@/components/explore/map/place-marker-kind"
import type { MapNodeState } from "@/lib/game/explore/travel-types"
import { MapLockIcon } from "@/components/explore/map/map-lock-icon"
import styles from "@/components/explore/map/region-map.module.css"
import { cn } from "@/lib/utils"

export type MapNodeMarkerProps = {
  id: string
  label: string
  name: string
  kind: "location" | "region_hub"
  state: MapNodeState
  selected?: boolean
  tracked?: boolean
  romancePresent?: boolean
  style?: React.CSSProperties
  onClick?: () => void
}

export function MapNodeMarker({
  id,
  label,
  name,
  kind,
  state,
  selected,
  tracked,
  romancePresent,
  style,
  onClick,
}: MapNodeMarkerProps) {
  const markerKind = markerKindForLocation(id, kind)
  const showLabel = state !== "undiscovered"
  const displayLabel = state === "rumored" ? "?" : label.slice(0, 22)

  return (
    <button
      type="button"
      className={cn(
        styles.markerHit,
        styles[`marker_${state}` as keyof typeof styles],
        selected && styles.markerSelected,
      )}
      style={style}
      aria-label={[name, state === "current" ? "you are here" : state, tracked && "tracked quest",
        romancePresent && "romance present"].filter(Boolean).join(", ")}
      title={name}
      aria-pressed={selected}
      onClick={onClick}
    >
      <span className={styles.markerVisual} aria-hidden>
        <MapMarkerIcon kind={markerKind} />
        {state === "locked" ? (
          <span className={styles.markerLockBadge}>
            <MapLockIcon />
          </span>
        ) : null}
        {tracked ? <span className={styles.markerQuestPin} aria-hidden /> : null}
        {romancePresent ? <span className={styles.markerRomanceDot} aria-hidden /> : null}
      </span>
      {showLabel ? <span className={styles.markerLabel}>{displayLabel}</span> : null}
    </button>
  )
}