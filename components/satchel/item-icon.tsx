"use client"

import Image from "next/image"
import { useState } from "react"
import type { ItemKind } from "@/lib/content/story-items"
import { kindPlaceholderEmoji, storyItemIconSrc } from "@/lib/game/item-icons"
import { cn } from "@/lib/utils"
import styles from "./satchel-items.module.css"

export function ItemIcon({
  storyItemId,
  kind,
  size = 64,
  className,
  priority,
}: {
  storyItemId: string
  kind: ItemKind
  size?: number
  className?: string
  priority?: boolean
}) {
  const [useImage, setUseImage] = useState(true)
  const src = storyItemIconSrc(storyItemId)
  const glyph = kindPlaceholderEmoji(kind)
  const glyphSize = Math.max(20, Math.round(size * 0.42))

  return (
    <span
      className={cn(styles.iconFrame, className)}
      style={{ width: size, height: size }}
      aria-hidden
    >
      {useImage ? (
        <Image
          src={src}
          alt=""
          width={size}
          height={size}
          className={styles.iconImg}
          priority={priority}
          onError={() => setUseImage(false)}
        />
      ) : (
        <span className={styles.glyph} style={{ fontSize: glyphSize }}>
          {glyph}
        </span>
      )}
    </span>
  )
}