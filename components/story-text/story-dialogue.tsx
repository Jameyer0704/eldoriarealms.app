import { SpeakerChip } from "@/components/dialogue/speaker-chip"
import styles from "./story-text.module.css"

export function StoryDialogue({
  speaker,
  text,
  npcId,
}: {
  speaker: string | null
  text: string
  npcId?: string
}) {
  return (
    <blockquote className={styles.dialogue}>
      {speaker ? <SpeakerChip name={speaker} npcId={npcId} /> : null}
      <p className={styles.dialogueText}>&ldquo;{text}&rdquo;</p>
    </blockquote>
  )
}