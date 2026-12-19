"use client"

import styles from "./locations.module.css"

export function PresenceLine({ line }: { line: string }) {
  return <p className={styles.presence}>{line}</p>
}