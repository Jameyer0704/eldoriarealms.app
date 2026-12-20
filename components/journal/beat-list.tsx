import type { StoryBeatRecord } from "@/lib/game/story-beats/types"
import styles from "./journal.module.css"

export function BeatList({ beats }: { beats: StoryBeatRecord[] }) {
  if (!beats.length) {
    return <p className={styles.empty}>The tale has not turned yet.</p>
  }
  return (
    <>
      <p className={styles.sectionTitle}>Story beats</p>
      <ul className={styles.stepList}>
        {beats.map((b) => (
          <li key={b.id} className={styles.stepItem} data-state="done">
            <strong>{b.title}</strong> — {b.text}
          </li>
        ))}
      </ul>
    </>
  )
}