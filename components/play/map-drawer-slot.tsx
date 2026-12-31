"use client"

import { MapDrawer } from "@/components/explore/map"
import { buildMapDrawerModel } from "@/lib/game/explore/map-drawer-model"
import type { MapDrawerTravelHandler } from "@/lib/game/explore/map-drawer-types"
import type { LocationId } from "@/lib/game/locations"
import styles from "./play.module.css"

/** Map slot. WS-6 MapDrawer owns the chart; travel goes through the turn pipeline. */
export function MapDrawerSlot({
  locationId,
  memory,
  blocked,
  blockedMessage,
  narration,
  onTravel,
}: {
  locationId: LocationId | undefined
  memory: Record<string, unknown> | null
  blocked?: boolean
  blockedMessage?: string | null
  narration?: string
  onTravel: MapDrawerTravelHandler
}) {
  if (!locationId) {
    return <p className={styles.modeStatus}>The map opens once your place is known.</p>
  }
  const model = buildMapDrawerModel(memory, locationId)
  return (
    <div className={styles.mapSlot} data-testid="map-drawer-slot">
      <MapDrawer
        locations={model.locations}
        currentLocationId={model.currentLocationId}
        locks={model.locks}
        questMarkers={model.questMarkers}
        narration={narration}
        travelBlockedReason={blocked ? blockedMessage ?? "Finish the current action before traveling." : null}
        onTravel={onTravel}
      />
    </div>
  )
}
