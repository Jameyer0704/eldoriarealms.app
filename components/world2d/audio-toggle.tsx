"use client"

import { useEffect, useState } from "react"
import { MIN_UI_TAP_TARGET_CSS_PX } from "@/lib/world2d/constants"
import { unlockWorld2dAudio } from "@/lib/world2d/audio"
import {
  AUDIO_MUTE_EVENT,
  browserMuteStorage,
  playbackMuted,
  readMutedPreference,
  writeMutedPreference,
} from "@/lib/world2d/audio/mute"

type AudioToggleProps = {
  className?: string
  onMuteChange?: (muted: boolean) => void
}

export function AudioToggle({ className, onMuteChange }: AudioToggleProps) {
  const [unlocked, setUnlocked] = useState(false)
  const [preference, setPreference] = useState<boolean | null>(null)

  useEffect(() => {
    setPreference(readMutedPreference(browserMuteStorage()))
    const sync = () => setPreference(readMutedPreference(browserMuteStorage()))
    const unlock = () => setUnlocked(true)
    window.addEventListener(AUDIO_MUTE_EVENT, sync)
    window.addEventListener("eldoria-world2d-audio-unlock", unlock)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(AUDIO_MUTE_EVENT, sync)
      window.removeEventListener("eldoria-world2d-audio-unlock", unlock)
      window.removeEventListener("storage", sync)
    }
  }, [])

  const muted = playbackMuted({ unlocked, preference, forcedMute: !unlocked })

  return (
    <button
      type="button"
      data-world2d-audio-toggle="1"
      aria-pressed={muted}
      aria-label={muted ? "Unmute world audio" : "Mute world audio"}
      className={className}
      style={{
        minWidth: MIN_UI_TAP_TARGET_CSS_PX,
        minHeight: MIN_UI_TAP_TARGET_CSS_PX,
        width: MIN_UI_TAP_TARGET_CSS_PX,
        height: MIN_UI_TAP_TARGET_CSS_PX,
      }}
      onClick={() => {
        const current = readMutedPreference(browserMuteStorage())
        const wasLocked = !unlocked
        unlockWorld2dAudio()
        setUnlocked(true)
        const nextMuted = wasLocked ? current === true : !(current === true)
        writeMutedPreference(browserMuteStorage(), nextMuted)
        setPreference(nextMuted)
        onMuteChange?.(nextMuted)
        window.dispatchEvent(new Event(AUDIO_MUTE_EVENT))
      }}
    >
      {muted ? "Muted" : "Sound"}
    </button>
  )
}
