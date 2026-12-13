"use client"

import { useCallback, useEffect, useState } from "react"
import {
  AMBIENCE_RECIPES,
  ambienceSnapshot,
  hydrateAmbiencePreference,
  loadAmbiencePreference,
  pauseAmbience,
  retainAmbienceHost,
  saveAmbiencePreference,
  setAmbienceVolume,
  startAmbience,
  subscribeAmbience,
  type AmbienceScene,
  type AmbienceSnapshot,
} from "@/lib/audio/ambience"

export function useAmbience() {
  const [snap, setSnap] = useState<AmbienceSnapshot>(() => ambienceSnapshot())

  useEffect(() => {
    const release = retainAmbienceHost()
    const stored = loadAmbiencePreference(typeof window === "undefined" ? null : window.localStorage)
    hydrateAmbiencePreference(stored)
    setSnap(ambienceSnapshot())
    const unsubscribe = subscribeAmbience(setSnap)
    return () => {
      unsubscribe()
      release()
    }
  }, [])

  const chooseScene = useCallback((next: AmbienceScene) => {
    const current = ambienceSnapshot()
    const pref = { scene: next, volume: current.volume }
    saveAmbiencePreference(window.localStorage, pref)
    if (next === "off") {
      pauseAmbience()
      hydrateAmbiencePreference(pref)
      return
    }
    hydrateAmbiencePreference(pref)
    startAmbience(next)
  }, [])

  const setVolume = useCallback((next: number) => {
    setAmbienceVolume(next)
    const current = ambienceSnapshot()
    saveAmbiencePreference(window.localStorage, { scene: current.scene, volume: current.volume })
  }, [])

  return { ...snap, chooseScene, setVolume, recipes: AMBIENCE_RECIPES }
}