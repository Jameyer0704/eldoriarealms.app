"use client"

import { useCallback, useEffect, useState } from "react"
import { getAudioDirector } from "./director"
import { AUDIO_SETTINGS_EVENT, prefersReducedMotion } from "./settings"
import type { AudioEmitPayload, AudioMood, AudioSnapshot, ListenerPose, Vec3Like } from "./types"

export function useAudio() {
  const [snap, setSnap] = useState<AudioSnapshot>(() => getAudioDirector().snapshot())

  useEffect(() => {
    const director = getAudioDirector()
    director.installUnlockListeners()
    director.setReducedMotion(prefersReducedMotion())
    const unsubscribe = director.subscribe(setSnap)
    const syncMotion = () => director.setReducedMotion(prefersReducedMotion())
    const media =
      typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null
    media?.addEventListener("change", syncMotion)
    const syncSettings = () => setSnap(director.snapshot())
    window.addEventListener(AUDIO_SETTINGS_EVENT, syncSettings)
    return () => {
      unsubscribe()
      media?.removeEventListener("change", syncMotion)
      window.removeEventListener(AUDIO_SETTINGS_EVENT, syncSettings)
    }
  }, [])

  const emit = useCallback((event: string, payload?: AudioEmitPayload) => {
    getAudioDirector().emit(event, payload)
  }, [])

  return {
    ...snap,
    emit,
    unlock: () => getAudioDirector().unlock(),
    setMuted: (muted: boolean) => getAudioDirector().setMuted(muted),
    setMasterVolume: (value: number) => getAudioDirector().setMasterVolume(value),
    setMusicVolume: (value: number) => getAudioDirector().setMusicVolume(value),
    setSfxVolume: (value: number) => getAudioDirector().setSfxVolume(value),
    setAmbientVolume: (value: number) => getAudioDirector().setAmbientVolume(value),
    setReducedAudio: (value: boolean) => getAudioDirector().setReducedAudio(value),
    setLocation: (locationId: string) => getAudioDirector().setLocation(locationId),
    setMood: (mood: AudioMood | string) => getAudioDirector().setMood(mood),
    playAt: (event: string, position: Vec3Like, payload?: AudioEmitPayload) =>
      getAudioDirector().playAt(event, position, payload),
    setListenerPose: (pose: ListenerPose) => getAudioDirector().setListenerPose(pose),
    setListenerFromCamera: (camera: unknown) =>
      getAudioDirector().setListenerFromCamera(camera as Parameters<ReturnType<typeof getAudioDirector>["setListenerFromCamera"]>[0]),
  }
}
