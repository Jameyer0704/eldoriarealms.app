import styles from "./dialogue.module.css"

export function PlayerLineBubble({ children }: { children: string }) {
  return <p className={styles.playerBubble}>{children}</p>
}