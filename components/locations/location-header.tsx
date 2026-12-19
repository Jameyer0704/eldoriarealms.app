"use client"

import { timeLabel, type TimeOfDay } from "@/lib/game/world-clock"
import styles from "./locations.module.css"

function TimeIcon({ time }: { time: TimeOfDay }) {
  const night = time === "night"
  return (
    <svg className={styles.timeIcon} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
      {night ? (
        <path d="M14 4a7 7 0 1 0 6 11" stroke="currentColor" strokeWidth="1.5" />
      ) : (
        <path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      )}
    </svg>
  )
}

export function LocationHeader({ locationName, time }: { locationName: string; time: TimeOfDay }) {
  return (
    <header className={styles.header}>
      <TimeIcon time={time} />
      <span>
        {locationName} · {timeLabel(time)}
      </span>
    </header>
  )
}