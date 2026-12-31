import styles from "./hud.module.css"

export function LocationPlaque({
  place,
  subtitle,
}: {
  place: string
  subtitle?: string
}) {
  return (
    <div className={styles.plaque} data-testid="location-plaque">
      <div className={styles.minimap} aria-hidden>
        <span className={styles.minimapDot} />
      </div>
      <div className={styles.locMeta}>
        <p className={styles.locName}>{place}</p>
        {subtitle ? <p className={styles.locSub}>{subtitle}</p> : null}
      </div>
    </div>
  )
}
