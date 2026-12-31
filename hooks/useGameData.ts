"use client"

import { useState, useCallback, useRef } from "react"
import type { GameEvent, InventoryItem, Player } from "@/lib/types"
import {
  getMyPlayer,
  getSessionPlayers,
} from "@/app/actions/game-actions"
import { getPlayerInventory } from "@/app/actions/inventory-actions"
import {
  getGameEvents,
  getGameEventsSince,
} from "@/app/actions/game-engine-actions"
import { latestEventCursor, mergeEventsById } from "@/lib/game/events"

function eventCreatedAtIso(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString()
  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString()
    if (typeof value === "string" && value.trim()) return value
  }
  return new Date().toISOString()
}

/**
 * Custom hook that owns the core server-synced game data (player, party,
 * events, inventory) plus the cursor-based incremental fetch logic used by
 * both the initial load and the SSE / poll refresh paths.
 *
 * Returns stable loadGameData + refs so callers (SSE callbacks, intervals)
 * can invoke the latest closure without causing re-subscriptions.
 */
export function useGameData(
  initialSessionId: string,
  initialPlayer: Player,
  seedEvents: GameEvent[] = [],
) {
  const [currentPlayer, setCurrentPlayer] = useState(initialPlayer)
  const [allPlayers, setAllPlayers] = useState<Player[]>([])
  const [events, setEvents] = useState<GameEvent[]>(seedEvents)
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [currentLocation, setCurrentLocation] = useState<string>(
    initialPlayer.location ?? "Rivervale",
  )

  const eventCursorRef = useRef<string | null>(null)
  const loadGameDataRef = useRef<() => void>(() => {})

  const loadGameData = useCallback(async () => {
    try {
      const [updatedPlayer, updatedPlayers, updatedEvents, updatedInventory] =
        await Promise.all([
          getMyPlayer(initialSessionId),
          getSessionPlayers(initialSessionId),
          eventCursorRef.current
            ? getGameEventsSince(initialSessionId, eventCursorRef.current)
            : getGameEvents(initialSessionId),
          getPlayerInventory(initialSessionId),
        ])

      if (updatedPlayer) {
        setCurrentPlayer(updatedPlayer)
        if (updatedPlayer.location) setCurrentLocation(updatedPlayer.location)
      }
      setAllPlayers(updatedPlayers)
      setEvents((existingEvents) => {
        // The raw rows from the action are intentionally loosely typed here;
        // we normalize to the client GameEvent shape the same way the prior
        // inline implementation did.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const mapped = (updatedEvents as any[]).map((e) => ({
          ...e,
          event_type: e.event_type,
          created_at: eventCreatedAtIso(e.created_at),
        })) as unknown as GameEvent[]

        const mergedEvents = eventCursorRef.current
          ? mergeEventsById(existingEvents, mapped)
          : mapped

        eventCursorRef.current = latestEventCursor(mergedEvents)
        return mergedEvents
      })
      setInventory(updatedInventory)
      return true
    } catch {
      // Background polling will retry. A manual refresh can report the failure.
      return false
    }
  }, [initialSessionId])

  const reloadFromScratch = useCallback(async () => {
    eventCursorRef.current = null
    await loadGameData()
  }, [loadGameData])

  // Keep the ref pointing at the latest loadGameData so SSE + interval
  // callbacks don't capture a stale closure.
  // (We intentionally do not include loadGameData in deps of the effect
  // that sets the ref — it is the writer.)
  // The caller in game-board is responsible for wiring the effect.

  return {
    // data
    currentPlayer,
    setCurrentPlayer,
    allPlayers,
    setAllPlayers,
    events,
    setEvents,
    inventory,
    setInventory,
    currentLocation,
    setCurrentLocation,

    // refresh
    loadGameData,
    reloadFromScratch,
    loadGameDataRef,
    eventCursorRef,
  }
}
