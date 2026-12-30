"use client"

import Image from "next/image"
import { useMemo, useState } from "react"
import {
  eldoriaPortraitPath,
  type PortraitMood,
  portraitSlugForNpc,
} from "@/lib/art/eldoria-plates"
import { cn } from "@/lib/utils"
import { isBlockedSpeakerName } from "@/lib/game/speaker-guard"
import styles from "./plates.module.css"

export type NpcPortraitShape = "rect" | "circle"

export type NpcPortraitProps = {
  name: string
  /** Kebab-case slug (`ysra-venn`) or npc id (`ysra_venn`). */
  npcSlug?: string
  src?: string
  mood?: PortraitMood
  /** CSS tint when a mood plate file is missing. */
  emotionTint?: Exclude<PortraitMood, "neutral">
  shape?: NpcPortraitShape
  size?: number
  speaking?: boolean
  romanceGlow?: boolean
  className?: string
  priority?: boolean
}

function monogramInitial(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return "?"
  const letter = [...trimmed][0]
  return letter?.toUpperCase() ?? "?"
}

export function NpcPortrait({
  name,
  npcSlug,
  src,
  mood = "neutral",
  emotionTint,
  shape = "rect",
  size = 44,
  speaking = false,
  romanceGlow = false,
  className,
  priority,
}: NpcPortraitProps) {
  const resolvedSrc = useMemo(() => {
    if (src) return src
    if (!npcSlug || isBlockedSpeakerName(npcSlug) || isBlockedSpeakerName(name)) return undefined
    return eldoriaPortraitPath(portraitSlugForNpc(npcSlug), mood)
  }, [src, npcSlug, mood, name])

  const [broken, setBroken] = useState(false)
  const showMonogram = !resolvedSrc || broken
  const initial = monogramInitial(name)
  const fontSize = Math.max(14, Math.round(size * 0.42))

  const tintClass =
    emotionTint === "warm"
      ? styles.portraitTintWarm
      : emotionTint === "guarded"
        ? styles.portraitTintGuarded
        : emotionTint === "hurt"
          ? styles.portraitTintHurt
          : undefined

  return (
    <div
      className={cn(
        styles.portraitFrame,
        shape === "circle" ? styles.portraitCircle : styles.portraitRect,
        speaking && styles.portraitSpeaking,
        romanceGlow && styles.portraitRomance,
        tintClass,
        className,
      )}
      style={{ width: size, minWidth: size, minHeight: size }}
      role="img"
      aria-label={name}
    >
      {showMonogram ? (
        <span className={styles.monogram} style={{ fontSize }} aria-hidden>
          {initial}
        </span>
      ) : (
        <div className="absolute inset-0">
          <Image
            src={resolvedSrc}
            alt=""
            fill
            sizes={`${size}px`}
            className={styles.portraitImage}
            onError={() => setBroken(true)}
            priority={priority}
            unoptimized
          />
        </div>
      )}
    </div>
  )
}