"use client"

import { CartoonPortraitFrame } from "@/components/bonds/cartoon-portrait-frame"
import { slugFromDisplayName } from "@/components/bonds/cartoon-portrait"

export function DialoguePresenceAvatar({
  name,
  npcId,
  size = 44,
  speaking = false,
}: {
  name: string
  npcId?: string
  size?: 36 | 44
  speaking?: boolean
}) {
  const id = npcId ?? slugFromDisplayName(name)
  return (
    <CartoonPortraitFrame
      npcId={id}
      name={name}
      size={size}
      variant="circle"
      speaking={speaking}
    />
  )
}