"use client"

import { useState, useEffect, useCallback, useRef } from "react"

export interface GameEventData {
  type: string
  data: unknown
  timestamp: number
}

export interface PlayerSync {
  id: string
  playerName: string
  characterName?: string
  characterClass?: string
  characterRace?: string
  isReady: boolean
  level: number
  currentHp?: number
  maxHp?: number
}

export interface SyncData {
  sessionStatus: "waiting" | "playing" | "paused" | "finished"
  currentTurnPlayerId?: string | null
  players: PlayerSync[]
}

interface UseGameEventsOptions {
  sessionId: string
  playerToken: string
  /** ISO timestamp cursor — SSE only streams events newer than this. */
  since?: string | null
  onEvent?: (event: GameEventData) => void
  onSync?: (data: SyncData) => void
  onConnect?: () => void
  onDisconnect?: () => void
  onError?: (error: Error) => void
  enabled?: boolean
}

interface UseGameEventsReturn {
  isConnected: boolean
  lastEvent: GameEventData | null
  players: PlayerSync[]
  sessionStatus: "waiting" | "playing" | "paused" | "finished" | null
  reconnect: () => void
  /** Close the stream and suppress automatic reconnect (e.g. on exit). */
  disconnect: () => void
}

export function useGameEvents({
  sessionId,
  playerToken,
  since = null,
  onEvent,
  onSync,
  onConnect,
  onDisconnect,
  onError,
  enabled = true,
}: UseGameEventsOptions): UseGameEventsReturn {
  const [isConnected, setIsConnected] = useState(false)
  const [lastEvent, setLastEvent] = useState<GameEventData | null>(null)
  const [players, setPlayers] = useState<PlayerSync[]>([])
  const [sessionStatus, setSessionStatus] = useState<"waiting" | "playing" | "paused" | "finished" | null>(null)

  const onEventRef = useRef(onEvent)
  const onSyncRef = useRef(onSync)
  const onConnectRef = useRef(onConnect)
  const onDisconnectRef = useRef(onDisconnect)
  const onErrorRef = useRef(onError)
  useEffect(() => {
    onEventRef.current = onEvent
    onSyncRef.current = onSync
    onConnectRef.current = onConnect
    onDisconnectRef.current = onDisconnect
    onErrorRef.current = onError
  }, [onEvent, onSync, onConnect, onDisconnect, onError])

  const eventSourceRef = useRef<EventSource | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const reconnectAttempts = useRef(0)
  const maxReconnectAttempts = 5
  const allowReconnectRef = useRef(true)

  const sinceRef = useRef(since)
  useEffect(() => {
    sinceRef.current = since ?? null
  }, [since])

  const teardown = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
      reconnectTimeoutRef.current = null
    }
    if (eventSourceRef.current) {
      eventSourceRef.current.close()
      eventSourceRef.current = null
    }
    setIsConnected(false)
  }, [])

  const disconnect = useCallback(() => {
    allowReconnectRef.current = false
    teardown()
  }, [teardown])

  const connect = useCallback(() => {
    if (!enabled || !sessionId || !playerToken) {
      teardown()
      return
    }
    if (!allowReconnectRef.current) return

    teardown()

    const params = new URLSearchParams({ token: playerToken })
    if (sinceRef.current) params.set("since", sinceRef.current)
    const url = `/api/game/${sessionId}/events?${params.toString()}`
    const eventSource = new EventSource(url)
    eventSourceRef.current = eventSource

    eventSource.onopen = () => {
      setIsConnected(true)
      reconnectAttempts.current = 0
      onConnectRef.current?.()
    }

    eventSource.onmessage = (event) => {
      try {
        const data: GameEventData = JSON.parse(event.data)
        setLastEvent(data)

        // Handle sync events specially
        if (data.type === "sync") {
          const syncData = data.data as SyncData
          setPlayers(syncData.players)
          setSessionStatus(syncData.sessionStatus)
          onSyncRef.current?.(syncData)
        } else if (data.type === "reconnect") {
          teardown()
          reconnectAttempts.current = 0
          reconnectTimeoutRef.current = setTimeout(() => connect(), 250)
        } else if (data.type !== "ping" && data.type !== "connected") {
          onEventRef.current?.(data)
        }
      } catch (error) {
        console.error("[SSE] Error parsing event:", error)
      }
    }

    eventSource.onerror = () => {
      setIsConnected(false)
      onDisconnectRef.current?.()

      if (!allowReconnectRef.current) return

      // Attempt to reconnect with exponential backoff
      if (reconnectAttempts.current < maxReconnectAttempts) {
        const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000)
        reconnectAttempts.current++

        reconnectTimeoutRef.current = setTimeout(() => {
          connect()
        }, delay)
      } else {
        onErrorRef.current?.(new Error("Max reconnection attempts reached"))
      }
    }
  }, [enabled, sessionId, playerToken, teardown])

  useEffect(() => {
    if (enabled) {
      allowReconnectRef.current = true
    }
  }, [enabled])

  const reconnect = useCallback(() => {
    reconnectAttempts.current = 0
    connect()
  }, [connect])

  useEffect(() => {
    connect()

    return () => {
      teardown()
    }
  }, [connect, teardown])

  return {
    isConnected,
    lastEvent,
    players,
    sessionStatus,
    reconnect,
    disconnect,
  }
}

/**
 * Hook for broadcasting game events
 */
export function useBroadcastEvent(sessionId: string, playerToken: string) {
  const broadcastEvent = useCallback(async (
    eventType: string,
    eventData: Record<string, unknown>
  ) => {
    try {
      const response = await fetch(`/api/game/${sessionId}/broadcast`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: playerToken,
          eventType,
          eventData,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to broadcast event")
      }

      return await response.json()
    } catch (error) {
      console.error("[Broadcast] Error:", error)
      throw error
    }
  }, [sessionId, playerToken])

  return { broadcastEvent }
}
