"use client"

import { MILESTONE_BUTTONS, milestonePromptLabel } from "@/lib/game/bonds"
import { CartoonPortraitFrame } from "./cartoon-portrait-frame"
import { slugFromDisplayName } from "./cartoon-portrait"
import styles from "./bonds.module.css"

export function MilestoneCard({
  npcName,
  npcId,
  onLeanIn,
  onNotYet,
  onFriendship,
}: {
  npcName: string
  npcId?: string
  onLeanIn?: () => void
  onNotYet?: () => void
  onFriendship?: () => void
}) {
  const id = npcId ?? slugFromDisplayName(npcName)
  return (
    <div
      className={`${styles.milestone} ${styles.milestonePulse}`}
      role="group"
      aria-label={milestonePromptLabel(npcName)}
    >
      <div className={styles.milestoneHeader}>
        <CartoonPortraitFrame
          npcId={id}
          name={npcName}
          mood="warm"
          size={72}
          variant="milestone"
        />
        <p className={styles.milestoneLabel}>{milestonePromptLabel(npcName)}</p>
      </div>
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