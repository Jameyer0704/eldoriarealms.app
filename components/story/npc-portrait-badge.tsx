import { portraitSrcForSpeaker } from "@/components/story/portrait-src"
import type { StorySpeaker } from "@/components/story/types"
import styles from "@/components/story/story.module.css"

export function NpcPortraitBadge({ speaker }: { speaker: StorySpeaker }) {
  const src = portraitSrcForSpeaker(speaker)
  const initial = speaker.name.trim().charAt(0).toUpperCase() || "?"
  return (
    <span className={styles.portraitBadge} data-testid="npc-portrait-badge">
      {src ? (
        // Portrait files are local painted/cartoon plates; next/image is unnecessary here.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className={styles.portraitImage}
          src={src}
          alt={`${speaker.name} portrait`}
          width={36}
          height={36}
        />
      ) : (
        <span className={styles.portraitFallback} aria-hidden="true">
          {initial}
        </span>
      )}
      <span className={styles.portraitName}>{speaker.name}</span>
    </span>
  )
}
