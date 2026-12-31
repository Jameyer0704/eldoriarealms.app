/** Public contract for the unified map drawer. WS-5 mounts `MapDrawer` with these props. */

export type MapDrawerLocation = {
  /** Graph id (`loc_harbor_docks`) or hyphen alias (`loc-harbor-docks`). */
  id: string
  /** Player-facing name drawn on the chart. */
  name: string
}

export type MapDrawerLock = {
  locationId: string
  /** Why the road is closed. Shown immediately; the tap never sends a turn. */
  reason: string
}

export type MapDrawerQuestMarker = {
  locationId: string
  questId: string
  /** Authoritative current step id (`trace_buyer` or `trace-buyer`). */
  stepId: string
  label?: string
}

export type MapTravelSuccess = {
  ok: true
  /** Narration committed with the turn. The drawer keeps it on screen. */
  narration?: string
  locationId?: string
}

export type MapTravelFailure = {
  ok: false
  /** Friendly retry copy. Must not be the "Turn unconfirmed" string. */
  message: string
  /** Narration already on the page. Failure must not clear it. */
  narration?: string
}

export type MapTravelResult = MapTravelSuccess | MapTravelFailure

export type MapDrawerTravelHandler = (
  locationId: string,
) => void | MapTravelResult | Promise<void | MapTravelResult>

export type MapDrawerProps = {
  /** Unlocked authored places, plus Rivervale while its road is closed. */
  locations: readonly MapDrawerLocation[]
  currentLocationId: string
  /** Closed roads and the reason each one is closed. */
  locks?: readonly MapDrawerLock[]
  /** Pins for the authoritative current quest step only. */
  questMarkers?: readonly MapDrawerQuestMarker[]
  /**
   * One-tap travel. The host calls the existing travel server action
   * (`sendPlayerAction` with a map `exploreTurn`, resolved by WS-1 turn-travel).
   * Locked places never invoke this.
   */
  onTravel: MapDrawerTravelHandler
  /** Last story narration. Kept visible when a travel turn fails. */
  narration?: string
  /** When set, open roads do not travel and this reason is shown. */
  travelBlockedReason?: string | null
  className?: string
}
