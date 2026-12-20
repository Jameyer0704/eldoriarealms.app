import styles from "./bonds.module.css"

export function BondsEmpty() {
  return (
    <div className={styles.emptyBlock}>
      <div className={styles.emptyVignette} aria-hidden>
        <div className={styles.emptyMonogramPair}>
          <span>Y</span>
          <span>·</span>
        </div>
      </div>
      <p className={styles.empty}>No one has taken your measure yet.</p>
    </div>
  )
}