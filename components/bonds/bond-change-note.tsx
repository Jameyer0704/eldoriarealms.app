import styles from "./bonds.module.css"

export function BondChangeNote({
  name,
  meter,
  direction,
}: {
  name: string
  meter: "Affinity" | "Trust" | "Tension"
  direction: "rises" | "falls"
}) {
  const verb = direction === "rises" ? "rises" : "falls"
  return (
    <p
      className={`${styles.note} ${direction === "rises" ? styles.noteRise : styles.noteFall}`}
      aria-live="polite"
    >
      {name} · {meter} {verb}
    </p>
  )
}