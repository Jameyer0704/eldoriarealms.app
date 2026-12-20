import styles from "@/components/explore/map/region-map.module.css"

const LEGEND = [
  { key: "current", label: "Current location" },
  { key: "open", label: "Open" },
  { key: "locked", label: "Locked" },
  { key: "undiscovered", label: "Undiscovered" },
] as const

export function MapLegend() {
  return (
    <ul className={styles.legend} aria-label="Map legend">
      {LEGEND.map((item) => (
        <li key={item.key}>
          <span className={styles.legendSwatch} data-legend-swatch={item.key} aria-hidden />
          {item.label}
        </li>
      ))}
    </ul>
  )
}
