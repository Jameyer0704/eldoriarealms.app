"use client"

import { useMemo, useState } from "react"
import { audio, LOCATION_AUDIO, MOODS } from "@/lib/audio"
import { useAudio } from "@/lib/audio/use-audio"
import styles from "./audio-board.module.css"

const UI_EVENTS = ["ui:page", "ui:parchment", "ui:click", "ui:choice", "ui:dice", "ui:gold", "ui:quest"] as const
const COMBAT_EVENTS = [
  "combat:hit",
  "combat:bow",
  "combat:spell",
  "combat:block",
  "combat:hurt",
  "combat:death",
  "combat:victory",
] as const
const FOOTSTEP_EVENTS = ["footstep:wood", "footstep:cobble", "footstep:dirt"] as const

export function AudioBoard() {
  const sound = useAudio()
  const [log, setLog] = useState<string[]>([])
  const locations = useMemo(() => Object.keys(LOCATION_AUDIO), [])

  const push = (line: string) => setLog((prev) => [line, ...prev].slice(0, 12))

  const fire = (event: string, payload?: { locationId?: string; mood?: string; surface?: string }) => {
    audio.emit(event, payload)
    push(`audio.emit('${event}'${payload ? `, ${JSON.stringify(payload)}` : ""})`)
  }

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <p className={styles.kicker}>Look A · game audio</p>
        <h1>Eldoria audio board</h1>
        <p className={styles.lead}>
          First tap unlocks Web Audio. Other workstreams call <code>audio.emit(&apos;combat:hit&apos;)</code> and{" "}
          <code>useAudio()</code>. Beds follow location and mood.
        </p>
      </header>

      <section className={styles.panel}>
        <h2>Mix</h2>
        <div className={styles.row}>
          <button type="button" onClick={() => sound.unlock()}>
            Unlock
          </button>
          <button type="button" onClick={() => sound.setMuted(!sound.muted)}>
            {sound.muted ? "Unmute" : "Mute"}
          </button>
          <label>
            <input
              type="checkbox"
              checked={sound.reducedAudio}
              onChange={(event) => sound.setReducedAudio(event.target.checked)}
            />
            Reduced audio
          </label>
          <span className={styles.status}>
            {sound.unlocked ? "unlocked" : "locked"} · {sound.locationId} · {sound.mood}
            {sound.reducedMotion ? " · reduced motion" : ""}
          </span>
        </div>
        <label className={styles.slider}>
          Master
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={sound.master}
            onChange={(event) => sound.setMasterVolume(Number(event.target.value))}
          />
        </label>
        <label className={styles.slider}>
          Music
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={sound.music}
            onChange={(event) => sound.setMusicVolume(Number(event.target.value))}
          />
        </label>
        <label className={styles.slider}>
          Ambient
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={sound.ambient}
            onChange={(event) => sound.setAmbientVolume(Number(event.target.value))}
          />
        </label>
        <label className={styles.slider}>
          SFX
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={sound.sfx}
            onChange={(event) => sound.setSfxVolume(Number(event.target.value))}
          />
        </label>
      </section>

      <section className={styles.panel}>
        <h2>Location</h2>
        <div className={styles.wrap}>
          {locations.map((id) => (
            <button
              key={id}
              type="button"
              data-active={sound.locationId === id}
              onClick={() => {
                sound.setLocation(id)
                fire("world:location", { locationId: id })
              }}
            >
              {id}
            </button>
          ))}
        </div>
        <p className={styles.hint}>Harbor Docks id used by the 3D levels: loc-harbor-docks</p>
      </section>

      <section className={styles.panel}>
        <h2>Mood</h2>
        <div className={styles.wrap}>
          {MOODS.map((mood) => (
            <button
              key={mood}
              type="button"
              data-active={sound.mood === mood}
              onClick={() => {
                sound.setMood(mood)
                fire("world:mood", { mood })
              }}
            >
              {mood}
            </button>
          ))}
        </div>
      </section>

      <section className={styles.panel}>
        <h2>UI</h2>
        <div className={styles.wrap}>
          {UI_EVENTS.map((event) => (
            <button key={event} type="button" onClick={() => fire(event)}>
              {event}
            </button>
          ))}
        </div>
      </section>

      <section className={styles.panel}>
        <h2>Combat</h2>
        <div className={styles.wrap}>
          {COMBAT_EVENTS.map((event) => (
            <button key={event} type="button" onClick={() => fire(event)}>
              {event}
            </button>
          ))}
          <button type="button" onClick={() => sound.playAt("combat:hit", [4, 0, -2])}>
            positional hit
          </button>
        </div>
      </section>

      <section className={styles.panel}>
        <h2>Footsteps</h2>
        <div className={styles.wrap}>
          {FOOTSTEP_EVENTS.map((event) => (
            <button key={event} type="button" onClick={() => fire(event)}>
              {event}
            </button>
          ))}
        </div>
      </section>

      <section className={styles.panel}>
        <h2>Event log</h2>
        <ol className={styles.log}>
          {log.map((line, index) => (
            <li key={`${line}-${index}`}>{line}</li>
          ))}
        </ol>
      </section>
    </div>
  )
}
