"use client"

import Image from "next/image"
import { useEffect, useState } from "react"
import { resolveStagePortrait } from "@/lib/art/stage-portraits"
import type { SceneStageSpeaker } from "@/components/stage/types"
import styles from "./scene-stage.module.css"
import { cn } from "@/lib/utils"

function monogram(name: string): string {
  const letter = [...name.trim()][0]
  return letter ? letter.toUpperCase() : "?"
}

export function PortraitStage({
  speaker,
  reducedMotion,
}: {
  speaker: SceneStageSpeaker | null | undefined
  reducedMotion: boolean
}) {
  const [visible, setVisible] = useState<SceneStageSpeaker | null>(speaker ?? null)
  const [entered, setEntered] = useState(Boolean(speaker))
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    if (!speaker) {
      setEntered(false)
      const timer = window.setTimeout(() => setVisible(null), reducedMotion ? 0 : 280)
      return () => window.clearTimeout(timer)
    }
    setBroken(false)
    setVisible(speaker)
    if (reducedMotion) {
      setEntered(true)
      return
    }
    setEntered(false)
    const frame = window.requestAnimationFrame(() => setEntered(true))
    return () => window.cancelAnimationFrame(frame)
  }, [speaker, reducedMotion])

  if (!visible) return null

  const portrait = resolveStagePortrait(visible.id, visible.mood ?? "neutral", visible.name)
  const side = visible.side ?? "left"
  const showArt = Boolean(portrait.src) && !broken

  return (
    <figure
      className={cn(
        styles.speaker,
        side === "right" ? styles.speakerRight : styles.speakerLeft,
        entered && styles.speakerIn,
        reducedMotion && styles.speakerReduced,
      )}
      data-mood={portrait.mood}
      data-family={portrait.family}
      data-testid="stage-speaker"
    >
      <div
        className={cn(
          styles.speakerFrame,
          portrait.family === "painted" && portrait.fallbackMood && styles[`mood_${portrait.mood}`],
        )}
      >
        {showArt ? (
          <Image
            key={portrait.src ?? visible.id}
            src={portrait.src!}
            alt=""
            fill
            sizes="(max-width: 639px) 42vw, 280px"
            className={styles.speakerImage}
            unoptimized
            onError={() => setBroken(true)}
          />
        ) : (
          <div className={styles.speakerMonogram} aria-hidden>
            {monogram(visible.name)}
          </div>
        )}
      </div>
      <figcaption className={styles.speakerName}>{visible.name}</figcaption>
    </figure>
  )
}
