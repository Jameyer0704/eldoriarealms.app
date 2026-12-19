"use client"

import { eldoriaLocationPlatePath, normalizeTimeOfDay } from "@/lib/art/eldoria-plates"
import { atmosphereForLocation, type LocationId } from "@/lib/game/locations"
import { formatPresenceLine, presentNpcIds } from "@/lib/game/location-presence"
import { buildRoomUiState } from "@/lib/game/room-actions"
import type { RomanceStage } from "@/lib/game/bonds/types"
import type { InventoryItem } from "@/lib/types"
import { LocationHeader } from "./location-header"
import { PresenceLine } from "./presence-line"
import { RoomActionChips } from "./room-action-chips"
import { ExitChips } from "./exit-chips"
import styles from "./locations.module.css"

export function LocationScene({
  locationId,
  memory,
  inventory,
  bondStages,
  disabled,
  showArrival,
  onChoose,
}: {
  locationId: LocationId
  memory?: Record<string, unknown> | null
  inventory?: readonly InventoryItem[]
  bondStages?: Record<string, RomanceStage>
  disabled?: boolean
  showArrival?: boolean
  onChoose: (label: string) => void
}) {
  const state = buildRoomUiState({ locationId, memory, inventory })
  const presence = formatPresenceLine(
    presentNpcIds(locationId, state.clock.time, memory ?? null, bondStages),
  )
  const atmosphere = atmosphereForLocation(state.location, state.clock.time)
  const plate = eldoriaLocationPlatePath(
    state.location.id,
    normalizeTimeOfDay(state.clock.time),
  )

  return (
    <div className={styles.scene} data-location-scene>
      <div className={styles.artWrap}>
        <div className={styles.artFallback} aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.art} src={plate} alt="" onError={(e) => { e.currentTarget.style.display = "none" }} />
        </div>
        <div className={styles.artFade} />
        {showArrival && <p className={styles.arrival}>{state.arrivalLine}</p>}
      </div>
      <LocationHeader locationName={state.location.name} time={state.clock.time} />
      <PresenceLine line={presence} />
      <p className={styles.atmosphere}>{atmosphere}</p>
      <RoomActionChips actions={state.actions} disabled={disabled} onChoose={onChoose} />
      <ExitChips
        exits={state.exits}
        waitLabel={state.waitLabel}
        disabled={disabled}
        onChoose={onChoose}
      />
    </div>
  )
}