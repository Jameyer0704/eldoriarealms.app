"use client"

import { useEffect, useRef } from "react"
import { getAudioDirector } from "@/lib/audio/director"
import type { CombatEncounter } from "@/lib/game/combat/types"

export function PlayAudioHost({
  locationId,
  weather,
  timeOfDay,
  inCombat,
  combatEncounter,
  streaming,
  turnCount,
}: {
  locationId: string | undefined
  weather: string
  timeOfDay: string
  inCombat: boolean
  combatEncounter: CombatEncounter | null
  streaming: boolean
  turnCount: number
}) {
  const lastFeedback = useRef<string | null>(null)
  const lastTurn = useRef(turnCount)
  const lastStreaming = useRef(streaming)

  useEffect(() => {
    const director = getAudioDirector()
    director.installUnlockListeners()
  }, [])

  useEffect(() => {
    if (!locationId) return
    const director = getAudioDirector()
    director.setLocation(locationId)
    director.emit("world:location", { locationId })
  }, [locationId])

  useEffect(() => {
    const director = getAudioDirector()
    if (combatEncounter?.status === "victory") director.setMood("victory")
    else if (inCombat || combatEncounter?.status === "active") director.setMood("combat")
    else if (weather === "storm" || weather === "rain") director.setMood("tense")
    else if (timeOfDay === "night" || timeOfDay === "midnight") director.setMood("tense")
    else director.setMood("explore")
  }, [combatEncounter?.status, inCombat, timeOfDay, weather])

  useEffect(() => {
    const feedback = combatEncounter?.lastFeedback
    if (!feedback) return
    const key = `${combatEncounter?.revision}:${feedback.kind}:${feedback.text}`
    if (lastFeedback.current === key) return
    lastFeedback.current = key
    const director = getAudioDirector()
    if (feedback.kind === "damage") director.emit("combat:hit")
    else if (feedback.kind === "miss") director.emit("combat:hurt")
    else if (feedback.kind === "defend") director.emit("combat:block")
    if (combatEncounter?.fighters.some((fighter) => fighter.team === "enemy" && fighter.hp <= 0)) {
      director.emit("combat:death")
    }
    if (combatEncounter?.status === "victory") director.emit("combat:victory")
  }, [combatEncounter])

  useEffect(() => {
    if (turnCount > lastTurn.current) getAudioDirector().emit("ui:page")
    lastTurn.current = turnCount
  }, [turnCount])

  useEffect(() => {
    if (streaming && !lastStreaming.current) getAudioDirector().emit("ui:parchment")
    lastStreaming.current = streaming
  }, [streaming])

  return null
}
