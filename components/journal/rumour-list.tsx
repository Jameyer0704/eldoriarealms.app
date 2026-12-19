import styles from "./journal.module.css"

export function RumourList({
  rumours,
}: {
  rumours: { id: string; text: string; source: string }[]
}) {
  if (!rumours.length) {
    return <p className={styles.empty}>No rumours have reached you yet.</p>
  }
  return (
  <>
      <p className={styles.sectionTitle}>Rumours</p>
      <ul className={styles.stepList}>
        {rumours.map((r) => (
          <li key={r.id} className={styles.stepItem} data-state="done">
            {r.text}
          </li>
        ))}
      </ul>
    </>
  )
}