"use client"

import { shippedBoardPortraitSrc } from "@/components/game/board-cartoon-portraits"
import type { NpcTalkContext } from "@/lib/world2d/npc/context"
import styles from "./play.module.css"

export function NpcDialogueOverlay({
  context,
  body,
  onClose,
}: {
  context: NpcTalkContext
  body?: string
  onClose: () => void
}) {
  const portraitSrc = shippedBoardPortraitSrc(context.npc_id || context.name, "neutral")
  const line =
    body?.trim() ||
    context.authoredGreeting?.text ||
    `${context.name} is here at ${context.locationName}.`
  return (
    <section className={styles.dialogue} data-testid="npc-dialogue-overlay" aria-label={`${context.name} dialogue`}>
      {portraitSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={portraitSrc} alt="" />
      ) : (
        <span className={styles.dialogueFallback} aria-hidden>
          {context.name.slice(0, 1)}
        </span>
      )}
      <div className={styles.dialogueCopy}>
        <h3>{context.name}</h3>
        <p>{line}</p>
      </div>
      <button type="button" className={styles.closeTalk} onClick={onClose}>
        Close
      </button>
    </section>
  )
}
