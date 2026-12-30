"use client"

import Image from "next/image"
import { useEffect, useMemo, useState } from "react"
import {
  monogramForName,
  portraitFallbackChain,
  type CartoonPortraitMood,
} from "./cartoon-portrait"
import styles from "./bonds.module.css"
import { cn } from "@/lib/utils"

export function CartoonPortraitFrame({
  npcId,
  name,
  mood = "neutral",
  size = 56,
  variant = "card",
  speaking = false,
  sparkPlus = false,
  className,
}: {
  npcId: string
  name: string
  mood?: CartoonPortraitMood
  size?: 36 | 44 | 56 | 64 | 72 | 160
  variant?: "card" | "detail" | "milestone" | "circle"
  speaking?: boolean
  sparkPlus?: boolean
  className?: string
}) {
  const chain = useMemo(() => portraitFallbackChain(npcId, mood), [npcId, mood])
  const [index, setIndex] = useState(0)
  const [failedAll, setFailedAll] = useState(false)
  const height = variant === "circle" ? size : Math.round((size * 5) / 4)

  useEffect(() => {
    setIndex(0)
    setFailedAll(false)
  }, [chain.join("|")])

  const frameClass = cn(
    variant === "detail"
      ? styles.portraitDetail
      : variant === "milestone"
        ? styles.portraitMilestone
        : variant === "circle"
          ? styles.portraitCircle
          : size >= 64
            ? `${styles.portraitFrame} ${styles.portraitDesktop}`
            : styles.portraitFrame,
    speaking && styles.portraitSpeaking,
    sparkPlus && styles.portraitSpark,
    mood === "warm" && styles.portraitMoodWarm,
    mood === "guarded" && styles.portraitMoodGuarded,
    mood === "hurt" && styles.portraitMoodHurt,
    className,
  )

  if (chain.length === 0) {
    return (
      <div
        className={cn(frameClass, styles.monogram)}
        style={{ width: size, height }}
        aria-hidden
      >
        {monogramForName(name)}
      </div>
    )
  }

  if (failedAll) {
    return (
      <div
        className={cn(frameClass, styles.monogram)}
        style={{ width: size, height }}
        aria-hidden
      >
        {monogramForName(name)}
      </div>
    )
  }

  const src = chain[index]!

  return (
    <div className={frameClass} style={{ width: size, height }} data-portrait-mood={mood}>
      <Image
        key={src}
        src={src}
        alt=""
        width={size}
        height={height}
        className={cn(styles.portraitImg, styles.portraitSwap)}
        onError={() => {
          if (index >= chain.length - 1) setFailedAll(true)
          else setIndex((i) => i + 1)
        }}
        unoptimized
      />
    </div>
  )
}