"use client"

import { useId, useState, type Ref } from "react"
import { useReaderPreferences } from "@/hooks/useReaderPreferences"
import { playSfx, unlockSfx } from "@/lib/audio/sfx"
import { tideView, type TideSave } from "@/lib/game/tideglass"
import styles from "./starling-song.module.css"

export function starlingVerse(save: TideSave) {
  const trip = save.outing
  if (trip?.at !== "tavern" || trip.trial?.foe !== 0) return
  const { step, ally, place, choices, canRestore, dialogue } = tideView(save)
  if (!choices.length) return
  const ysra = save.moves[0] === "ferry"
  const name = ally.name.split(" ")[0]
  if (!step)
    return "Two notes, two ways out. Back at Harbor Docks, cast off with Ysra to free the twelve or trust Orren to keep the evidence."
  if (save.moves[2] === "dance" && !trip.date)
    return trip.danced
      ? `That’s half a duet. Follow the starling to Moon Garden and tell ${name} what you want after the dance.`
      : `Hear that pause? ${name} left you room to step in. Follow the starling to Moon Garden and take the offered hand.`

  const refrain =
    trip.date === "vow"
      ? ysra
        ? "That’s Ysra tapping your blue teacup."
        : "Orren’s seventh step! I know that tune."
      : trip.date === "voyage"
        ? ysra
          ? "Hear the waves in Ysra’s secret cove?"
          : "That high note’s the star in Orren’s dawn lens."
        : `I know that ${ysra ? "ferry call" : "tower chime"}. It’s ${name}’s.`

  // Point to a real option in this save. Never recommend an unavailable route.
  if (step === 9)
    return `${refrain} Back at the Salt Archive, follow Neris’s note. ${dialogue.slice(1, -1)}`
  const target =
    step === 2 ? "pact" : step === 3 && !canRestore ? "hide" : step === 5 ? "dive" : undefined
  const next = choices.find((choice) => choice.id === target) ?? choices[0]
  return `${refrain} Back at ${place}, try ‘${next.label}’. ${next.stake}`
}

export function StarlingSong({ save, buttonRef }: { save: TideSave; buttonRef?: Ref<HTMLButtonElement> }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const { prefs } = useReaderPreferences()
  const verse = starlingVerse(save)
  if (!verse) return null
  return (
    <div className={styles.song}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          if (!open && prefs.sfxEnabled) {
            unlockSfx()
            playSfx("milestone", true)
          }
          setOpen(!open)
        }}
      >
        <svg viewBox="0 0 62 38" width="62" height="38" aria-hidden="true">
          <path fill="#8ad8d2" d="M1 32l10-13L4 6l17 8q5-9 12-4l6 4-5 1Q32 29 14 26z" />
          <path fill="#fff0cf" d="M4 6l17 8 4 7-13-2zm11 20 13-5-5 5z" />
          <circle cx="29" cy="13" r="1.4" fill="#081929" />
          <g fill="currentColor">
            <path d="M44 17v10a3.5 2.5-20 1 1-2-2V15l7 2v2z" />
            <path d="M54 6v10a3.5 2.5-20 1 1-2-2V4l7 2v2z" />
          </g>
        </svg>
        {open ? "Fold the starling’s wings" : "Listen to the Starling charm"}
      </button>
      <div id={id} role="status">
        {open && <blockquote>Miri leans closer. “{verse}”</blockquote>}
      </div>
    </div>
  )
}
