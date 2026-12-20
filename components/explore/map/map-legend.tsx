"use client"

import styles from "@/components/explore/map/region-map.module.css"

const LEGEND = [
  { key: "current", label: "Current location" },
  { key: "open", label: "Open" },
  { key: "locked", label: "Locked" },
  { key: "undiscovered", label: "Undiscovered" },
] as const

export function MapLegend() {
  return (
    <aside className={styles.legendPanel} aria-label="Map legend">
      <ul className={styles.legend}>
        {LEGEND.map((item) => (
          <li key={item.key}>
            <span className={styles.legendSwatch} data-legend-swatch={item.key} aria-hidden />
            {item.label}
          </li>
        ))}
      </ul>
      <ul className={styles.legendNotes}>
        <li>
          <span>?</span> marks a rumored place you have heard of but not visited.
        </li>
        <li>
          <span>Enter</span> opens the place you are already in.
        </li>
        <li>
          <span>Travel</span> walks you to a neighboring place.
        </li>
        <li>
          <span>Go straight there</span> returns to a place you have already visited.
        </li>
      </ul>
    </aside>
  )
}
