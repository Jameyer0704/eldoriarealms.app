import styles from "./story-text.module.css"

export function StoryDialogue({
  speaker,
  text,
}: {
  speaker: string | null
  text: string
}) {
  return (
    <blockquote className={styles.dialogue}>
      {speaker ? <p className={styles.speaker}>{speaker}</p> : null}
      <p className={styles.dialogueText}>&ldquo;{text}&rdquo;</p>
    </blockquote>
  )
}