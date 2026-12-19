"use client"

import styles from "./journal.module.css"

export type QuestFilter = "All" | "Main" | "Romance" | "Factions"

const FILTERS: QuestFilter[] = ["All", "Main", "Romance", "Factions"]

export function QuestFilters({
  value,
  onChange,
}: {
  value: QuestFilter
  onChange: (f: QuestFilter) => void
}) {
  return (
    <div className={styles.filters} role="group" aria-label="Quest filters">
      {FILTERS.map((f) => (
        <button
          key={f}
          type="button"
          className={styles.filterChip}
          data-active={value === f}
          aria-pressed={value === f}
          onClick={() => onChange(f)}
        >
          {f}
        </button>
      ))}
    </div>
  )
}