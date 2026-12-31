"use client"

import { useAudio } from "@/lib/audio/use-audio"
import styles from "./play.module.css"

export function PlayAudioSettings() {
  const audio = useAudio()
  return (
    <div className={styles.audioSettings}>
      <label className={styles.audioRow}>
        <span>Mute world audio</span>
        <input
          type="checkbox"
          checked={audio.muted}
          aria-label="Mute world audio"
          onChange={(event) => audio.setMuted(event.target.checked)}
        />
      </label>
      <label className={styles.audioRow}>
        <span>Volume</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={audio.master}
          onChange={(event) => audio.setMasterVolume(Number(event.target.value))}
        />
      </label>
    </div>
  )
}
