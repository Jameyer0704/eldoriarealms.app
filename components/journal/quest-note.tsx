import type { QuestNotePayload } from "@/lib/game/quests/notes"
import styles from "./journal.module.css"

export function QuestNote({ note }: { note: QuestNotePayload }) {
  const text = note.text
  if (!text) return null
  return (
    <div className={styles.card} role="status" aria-live="polite">
      <p className={styles.cardLine}>{text}</p>
    </div>
  )
}