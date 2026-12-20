"use client"

import { CartoonPortraitFrame } from "@/components/bonds/cartoon-portrait-frame"
import { isBlockedSpeakerName } from "@/lib/game/speaker-guard"
import { npcDefinitionByName } from "@/lib/world/npc-cast"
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
  const resolved = npcDefinitionByName(name)
  const id = resolved?.id ?? npcId
  return (
    <div className={styles.speakerChip}>
      {resolved && id ? (
        <CartoonPortraitFrame
          npcId={id}
          name={name}
          size={size}
          variant="circle"
          speaking={speaking}
        />
      ) : null}
      <p className={styles.speakerChipName}>{name}</p>
    </div>
  )
}