import { sameLocationId } from "@/lib/game/location-id"
import type { MapDrawerLock, MapTravelResult } from "@/lib/game/explore/map-drawer-types"

export const MAP_TRAVEL_RETRY =
  "The road is still open. Retry when you are ready. Your story stays on the page."

export const MAP_TRAVEL_RETRY_UNCONFIRMED =
  "The road blurred for a moment. Retry to keep going. Your story stays on the page."

/** Lock reason for a destination, if the host marked that road closed. */
export function mapLockReason(
  locationId: string,
  locks: readonly MapDrawerLock[] | undefined,
): string | undefined {
  if (!locks?.length) return undefined
  const hit = locks.find(
    (lock) => lock.locationId === locationId || sameLocationId(lock.locationId, locationId),
  )
  const reason = hit?.reason.trim()
  return reason || undefined
}

export function isMapTravelFailureCopy(message: string): boolean {
  return /turn unconfirmed/i.test(message)
}

/** Player-facing failure. Never repeats the unconfirmed-turn banner. */
export function mapTravelFailureMessage(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : ""
  if (!raw || isMapTravelFailureCopy(raw) || /TURN_UNCONFIRMED/.test(raw)) {
    return MAP_TRAVEL_RETRY_UNCONFIRMED
  }
  if (/EXPLORE_REFUSED/i.test(raw)) {
    return "That road is closed. Your story stays on the page."
  }
  return MAP_TRAVEL_RETRY
}

export function normalizeMapTravelResult(
  value: void | MapTravelResult,
  narration?: string,
): MapTravelResult {
  if (!value) return { ok: true, narration }
  if (value.ok) {
    return { ok: true, narration: value.narration ?? narration, locationId: value.locationId }
  }
  const message = isMapTravelFailureCopy(value.message)
    ? MAP_TRAVEL_RETRY_UNCONFIRMED
    : value.message.trim() || MAP_TRAVEL_RETRY
  return {
    ok: false,
    message,
    narration: value.narration ?? narration,
  }
}

/**
 * Client gate used before `onTravel`. A locked road returns a refusal and
 * does not call `send`. The host must still enforce locks on the server.
 */
export async function runMapTravel(input: {
  locationId: string
  currentLocationId: string
  locks?: readonly MapDrawerLock[]
  narration?: string
  send: (locationId: string) => void | MapTravelResult | Promise<void | MapTravelResult>
}): Promise<MapTravelResult | { ok: false; blocked: true; message: string; narration?: string }> {
  if (sameLocationId(input.locationId, input.currentLocationId) || input.locationId === input.currentLocationId) {
    return {
      ok: false,
      blocked: true,
      message: "You are already here.",
      narration: input.narration,
    }
  }
  const locked = mapLockReason(input.locationId, input.locks)
  if (locked) {
    return { ok: false, blocked: true, message: locked, narration: input.narration }
  }
  try {
    const result = await input.send(input.locationId)
    return normalizeMapTravelResult(result, input.narration)
  } catch (error) {
    return {
      ok: false,
      message: mapTravelFailureMessage(error),
      narration: input.narration,
    }
  }
}
