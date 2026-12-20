"use client"

import { useEffect } from "react"
import type { QuestNotePayload } from "@/lib/game/quests/notes"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import styles from "./journal.module.css"

export function QuestNote({
  note,
  onDismiss,
}: {
  note: QuestNotePayload
  onDismiss?: () => void
}) {
  const reduced = useReducedMotion()
  const text = note.text

  useEffect(() => {
    if (!text || !onDismiss) return
    const ms = reduced ? 2000 : 4000
    const t = window.setTimeout(onDismiss, ms)
    return () => window.clearTimeout(t)
  }, [onDismiss, reduced, text])

  if (!text) return null
  const complete = note.kind === "complete"

  return (
    <button
      type="button"
      className={`${styles.questNote} ${complete ? styles.questNoteComplete : ""}`}
      role="status"
      aria-live="polite"
      onClick={onDismiss}
    >
      <p className={styles.noteText}>{text.length > 48 ? `${text.slice(0, 47)}…` : text}</p>
    </button>
  )
}

export function QuestNoteStack({
  notes,
  onDismiss,
}: {
  notes: readonly QuestNotePayload[]
  onDismiss?: (index: number) => void
}) {
  if (!notes.length) return null
  return (
    <div className={styles.noteStack}>
      {notes.map((note, i) => (
        <QuestNote
          key={`${note.kind}-${note.text}-${i}`}
          note={note}
          onDismiss={onDismiss ? () => onDismiss(i) : undefined}
        />
      ))}
    </div>
  )
}