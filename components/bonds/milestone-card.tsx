"use client"

import { MILESTONE_BUTTONS, milestonePromptLabel } from "@/lib/game/bonds"
import styles from "./bonds.module.css"

export function MilestoneCard({
  npcName,
  onLeanIn,
  onNotYet,
  onFriendship,
}: {
  npcName: string
  onLeanIn?: () => void
  onNotYet?: () => void
  onFriendship?: () => void
}) {
  return (
    <div className={styles.milestone} role="group" aria-label={milestonePromptLabel(npcName)}>
      <p className={styles.milestoneLabel}>{milestonePromptLabel(npcName)}</p>
      <div className={styles.milestoneActions}>
        <button
          type="button"
          className={`${styles.milestoneBtn} ${styles.milestoneBtnPrimary}`}
          onClick={onLeanIn}
        >
          {MILESTONE_BUTTONS.leanIn}
        </button>
        <button type="button" className={styles.milestoneBtn} onClick={onNotYet}>
          {MILESTONE_BUTTONS.notYet}
        </button>
        <button type="button" className={styles.milestoneBtn} onClick={onFriendship}>
          {MILESTONE_BUTTONS.friendship}
        </button>
      </div>
    </div>
  )
}