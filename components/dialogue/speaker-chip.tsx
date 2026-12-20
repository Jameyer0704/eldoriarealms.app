"use client"

import { CartoonPortraitFrame } from "@/components/bonds/cartoon-portrait-frame"
import { slugFromDisplayName } from "@/components/bonds/cartoon-portrait"
import { isBlockedSpeakerName } from "@/lib/game/speaker-guard"
import styles from "./dialogue.module.css"

export function SpeakerChip({
  name,
  npcId,
  speaking = true,
  size = 36,
}: {
  name: string
  npcId?: string
  speaking?: boolean
  size?: 36 | 44
}) {
  if (isBlockedSpeakerName(name)) return null
  const id = npcId ?? slugFromDisplayName(name)
  return (
    <div className={styles.speakerChip}>
      <CartoonPortraitFrame
        npcId={id}
        name={name}
        size={size}
        variant="circle"
        speaking={speaking}
      />
      <p className={styles.speakerChipName}>{name}</p>
    </div>
  )
}